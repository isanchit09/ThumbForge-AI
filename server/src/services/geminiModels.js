/**
 * Gemini image-model registry.
 *
 * The only place model ids live. `GEMINI_IMAGE_MODEL` can point the app at any
 * Gemini image model without touching feature code; the registry below tells
 * the service which output sizes that model actually supports.
 *
 * Source: https://ai.google.dev/gemini-api/docs/image-generation
 */

export const DEFAULT_IMAGE_MODEL = 'gemini-nano-banana-2.1';

/** Output sizes this product exposes to users. */
export const IMAGE_SIZES = ['1K', '2K', '4K'];

/**
 * Known model -> supported `image_size` values.
 * Gemini 3.1 Flash Lite Image is 1K-only; all other current Nano Banana models
 * accept 1K, 2K and 4K.
 */
const MODEL_IMAGE_SIZES = {
  'gemini-nano-banana-2.1': ['1K', '2K', '4K'],
  'gemini-3-pro-image-preview': ['1K', '2K', '4K'],
  'gemini-3.1-flash-image': ['1K', '2K', '4K'],
  'gemini-3.1-flash-lite-image': ['1K'],
  'gemini-2.5-flash-image': ['1K'],
};

export function isKnownImageModel(model) {
  return Object.hasOwn(MODEL_IMAGE_SIZES, model);
}

export function supportedImageSizes(model) {
  return MODEL_IMAGE_SIZES[model] ?? IMAGE_SIZES;
}

export function isImageSizeSupported(model, size) {
  return supportedImageSizes(model).includes(size);
}
