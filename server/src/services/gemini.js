import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { ApiError } from '../utils/ApiError.js';
import { renderPlaceholderPng } from './mockImage.js';
import {
  DEFAULT_IMAGE_MODEL,
  IMAGE_SIZES,
  isImageSizeSupported,
  isKnownImageModel,
  supportedImageSizes,
} from './geminiModels.js';

let client = null;

function getClient() {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'AI_NOT_CONFIGURED',
      'Thumbnail generation is not configured yet. Add GEMINI_API_KEY to the server environment and restart.',
    );
  }

  if (!client) {
    client = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { timeout: env.geminiTimeoutMs },
    });
  }

  return client;
}

export function imageProviderStatus() {
  if (env.mockImages) return 'mock';
  return env.geminiApiKey ? 'gemini' : 'unconfigured';
}

export function activeModelName() {
  return env.geminiImageModel || DEFAULT_IMAGE_MODEL;
}

/** Output sizes the configured model can actually produce (for the client UI). */
export function activeModelImageSizes() {
  if (env.mockImages) return [...IMAGE_SIZES];
  return [...supportedImageSizes(activeModelName())];
}

/**
 * Resolve the requested output size, falling back to the server default and
 * refusing sizes the configured model cannot produce.
 */
function resolveImageSize(model, requested) {
  const size = requested || env.geminiImageSize;

  if (!IMAGE_SIZES.includes(size)) {
    throw new ApiError(422, 'UNSUPPORTED_IMAGE_SIZE', 'Choose a supported image resolution.');
  }

  if (!isKnownImageModel(model)) {
    logger.warn(
      { model },
      'GEMINI_IMAGE_MODEL is not in the model registry; image-size support cannot be verified',
    );
  }

  if (!isImageSizeSupported(model, size)) {
    throw new ApiError(
      422,
      'UNSUPPORTED_IMAGE_SIZE',
      `The configured image model only supports ${supportedImageSizes(model).join(', ')} output. Choose a different resolution.`,
    );
  }

  return size;
}

/**
 * Generate a thumbnail image with Gemini (Interactions API).
 * Returns { buffer, mimeType, model, imageSize }.
 */
export async function generateThumbnailImage({ prompt, aspectRatio, resolution, palette, title }) {
  const imageSize = resolution || env.geminiImageSize;

  if (env.mockImages) {
    logger.warn({ aspectRatio, imageSize }, 'GEMINI_MOCK_IMAGES enabled — returning placeholder artwork');
    return {
      buffer: renderPlaceholderPng({ aspectRatio, palette, resolution: imageSize, title }),
      mimeType: 'image/png',
      model: 'mock-placeholder',
      imageSize,
      note: 'Placeholder artwork generated locally because GEMINI_MOCK_IMAGES is enabled.',
    };
  }

  const ai = getClient();
  const model = activeModelName();
  const size = resolveImageSize(model, imageSize);

  try {
    return await requestImage(ai, { model, prompt, aspectRatio, imageSize: size });
  } catch (error) {
    throw translateGeminiError(error);
  }
}

/**
 * Low-level Interactions API call. Exported for unit tests; application code
 * should use generateThumbnailImage().
 *
 * Documented request shape (Interactions API image generation):
 *   response_format: { type: 'image', aspect_ratio, image_size }
 * The response carries base64 image data and its MIME type on output_image.
 * https://ai.google.dev/gemini-api/docs/image-generation
 */
export async function requestImage(ai, { model, prompt, aspectRatio, imageSize }) {
  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    response_format: {
      type: 'image',
      aspect_ratio: aspectRatio,
      image_size: imageSize,
    },
  });

  const status = interaction?.status;
  const failedStatuses = ['failed', 'cancelled', 'incomplete', 'budget_exceeded', 'requires_action'];
  if (status && failedStatuses.includes(status)) {
    const providerNote = (interaction?.errors ?? [])
      .map((entry) => entry?.message)
      .filter((message) => typeof message === 'string')
      .join(' ')
      .slice(0, 500);

    logger.warn({ model, status, providerNote }, 'Gemini interaction did not complete');

    if (/safety|blocked|prohibited|policy/i.test(providerNote)) {
      throw new ApiError(
        422,
        'PROMPT_BLOCKED',
        'The image model refused this request for safety reasons. Rephrase your title or brief and try again.',
      );
    }

    throw new ApiError(
      502,
      'GENERATION_INCOMPLETE',
      'The image model stopped before finishing the image. Try a shorter title or a simpler brief.',
    );
  }

  const image = interaction?.output_image;

  if (!image?.data) {
    logger.warn(
      { model, hasImage: Boolean(image), outputText: interaction?.output_text?.slice(0, 500) },
      'Gemini returned no inline image data',
    );
    throw new ApiError(
      502,
      'NO_IMAGE_RETURNED',
      'The image model did not return an image. Try rewording your brief or regenerating.',
    );
  }

  const mimeType = image.mime_type || 'image/png';
  if (!mimeType.startsWith('image/')) {
    throw new ApiError(502, 'NO_IMAGE_RETURNED', 'The image model returned an unexpected file type. Please try again.');
  }

  const buffer = Buffer.from(image.data, 'base64');
  if (buffer.byteLength === 0) {
    throw new ApiError(502, 'NO_IMAGE_RETURNED', 'The image model returned an empty image. Please try again.');
  }

  return { buffer, mimeType, model, imageSize };
}

export function translateGeminiError(error) {
  if (error instanceof ApiError) return error;

  const status = Number(error?.status);
  const message = String(error?.message ?? '');
  const providerCode = String(error?.code ?? '');

  logger.error({ err: error, geminiStatus: error?.status }, 'Gemini image generation failed');

  const looksLikeBilling =
    /billing|free tier|quota|credits|resource_exhausted/i.test(message) || providerCode === 'RESOURCE_EXHAUSTED';

  if (error?.name === 'TimeoutError' || /timeout|timed out|ETIMEDOUT|aborted|abort/i.test(message)) {
    return new ApiError(504, 'AI_TIMEOUT', 'Image generation took too long. Please try again.');
  }

  if (status === 400 || status === 422) {
    if (/safety|blocked|prohibited|policy/i.test(message)) {
      return new ApiError(
        422,
        'PROMPT_BLOCKED',
        'The image model refused this request for safety reasons. Rephrase your title or brief and try again.',
      );
    }
    if (/image_?size|resolution/i.test(message)) {
      return new ApiError(
        422,
        'UNSUPPORTED_IMAGE_SIZE',
        'The configured image model does not support that image size. Choose a different resolution.',
      );
    }
    return new ApiError(
      422,
      'GENERATION_REJECTED',
      'The image request was rejected. Try a different title, brief or aspect ratio.',
    );
  }

  if (status === 401) {
    return new ApiError(
      502,
      'AI_AUTH_FAILED',
      'The Gemini API key was rejected. Check GEMINI_API_KEY on the server.',
    );
  }

  if (status === 403) {
    if (looksLikeBilling) {
      return new ApiError(
        502,
        'AI_BILLING',
        'The Gemini project behind this API key has no billing or quota available. Check the Google AI Studio account.',
      );
    }
    return new ApiError(
      502,
      'AI_AUTH_FAILED',
      'The Gemini API key is not allowed to generate images. Check its permissions and GEMINI_API_KEY.',
    );
  }

  if (status === 404) {
    return new ApiError(
      502,
      'MODEL_UNAVAILABLE',
      'The configured Gemini image model is not available for this API key. Set GEMINI_IMAGE_MODEL to a model your key can use.',
    );
  }

  if (status === 429) {
    return new ApiError(
      429,
      'AI_RATE_LIMITED',
      'The image service is rate limiting this key or its quota is exhausted. Wait a minute and try again.',
    );
  }

  if (status >= 500) {
    return new ApiError(502, 'AI_UNAVAILABLE', 'The image service is temporarily unavailable. Please try again.');
  }

  if (looksLikeBilling) {
    return new ApiError(
      502,
      'AI_BILLING',
      'The Gemini project behind this API key has no billing or quota available. Check the Google AI Studio account.',
    );
  }

  return new ApiError(502, 'AI_FAILED', 'Image generation failed. Please try again.');
}
