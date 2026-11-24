import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThumbnailPrompt } from '../src/utils/thumbnailPrompt.js';
import {
  DEFAULT_IMAGE_MODEL,
  IMAGE_SIZES,
  isImageSizeSupported,
  isKnownImageModel,
  supportedImageSizes,
} from '../src/services/geminiModels.js';
import { requestImage, translateGeminiError } from '../src/services/gemini.js';
import { ApiError } from '../src/utils/ApiError.js';
import { Thumbnail } from '../src/models/Thumbnail.js';
import { ASPECT_RATIOS, PALETTES, STYLES } from '../../shared/catalog.js';

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const baseInput = {
  title: 'I Tested 7 AI Tools',
  prompt: 'A determined creator at a glowing workstation',
  aspectRatio: '16:9',
  palette: 'cyber',
  style: 'cinematic',
  niche: 'Technology',
};

const fakeClient = (response, capture) => ({
  interactions: {
    create: async (request) => {
      capture?.push(request);
      return response;
    },
  },
});

test('prompt composition includes headline, style, palette, niche and format', () => {
  const text = buildThumbnailPrompt(baseInput);

  assert.match(text, /YouTube thumbnail in 16:9 widescreen format/);
  assert.match(text, /Render exactly this headline: "I Tested 7 AI Tools"/);
  assert.match(text, /cinematic film still/);
  assert.match(text, /electric cyan and ultraviolet neon glow on deep navy/);
  assert.match(text, /For Technology viewers/);
  assert.match(text, /lower third/);
  assert.match(text, /no watermark/);
});

test('prompt composition respects custom colours and portrait placement', () => {
  const text = buildThumbnailPrompt({
    ...baseInput,
    aspectRatio: '9:16',
    style: '3d',
    customColors: { primary: '#112233', accent: '#AABBCC' },
  });

  assert.match(text, /YouTube Shorts cover in 9:16 vertical format/);
  assert.match(text, /primary #112233, accent #AABBCC/);
  assert.match(text, /upper third/);
  assert.match(text, /polished 3D render/);
  assert.doesNotMatch(text, /molten orange/);
});

test('prompt composition ignores a partial custom colour pair', () => {
  const text = buildThumbnailPrompt({ ...baseInput, customColors: { primary: '#112233', accent: '' } });
  assert.match(text, /electric cyan and ultraviolet neon glow on deep navy/);
  assert.doesNotMatch(text, /#112233/);
});

test('catalogue allowlists are unique, non-empty and enforced by the model', () => {
  const ids = (list) => list.map((item) => item.id);

  for (const list of [ASPECT_RATIOS, PALETTES, STYLES]) {
    const values = ids(list);
    assert.ok(values.length > 0);
    assert.equal(new Set(values).size, values.length);
  }

  assert.deepEqual(Thumbnail.schema.path('aspectRatio').enumValues, ids(ASPECT_RATIOS));
  assert.deepEqual(Thumbnail.schema.path('colors.palette').enumValues, ids(PALETTES));
  assert.deepEqual(Thumbnail.schema.path('style').enumValues, ids(STYLES));
  assert.deepEqual(Thumbnail.schema.path('imageSize').enumValues, IMAGE_SIZES);
});

test('image model registry exposes the default and per-model size allowlist', () => {
  assert.equal(DEFAULT_IMAGE_MODEL, 'gemini-nano-banana-2.1');
  assert.deepEqual(IMAGE_SIZES, ['1K', '2K', '4K']);
  assert.ok(isKnownImageModel('gemini-3.1-flash-lite-image'));
  assert.deepEqual(supportedImageSizes('gemini-3.1-flash-lite-image'), ['1K']);
  assert.equal(isImageSizeSupported('gemini-3.1-flash-lite-image', '2K'), false);
  assert.equal(isImageSizeSupported('gemini-nano-banana-2.1', '4K'), true);
  assert.deepEqual(supportedImageSizes('unknown-model'), IMAGE_SIZES);
});

test('requestImage sends the documented Interactions API image response_format', async () => {
  const captured = [];
  const ai = fakeClient({ status: 'completed', output_image: { data: PNG_BASE64, mime_type: 'image/png' } }, captured);

  const result = await requestImage(ai, {
    model: DEFAULT_IMAGE_MODEL,
    prompt: 'A test prompt',
    aspectRatio: '16:9',
    imageSize: '2K',
  });

  assert.deepEqual(captured[0], {
    model: 'gemini-nano-banana-2.1',
    input: 'A test prompt',
    response_format: { type: 'image', aspect_ratio: '16:9', image_size: '2K' },
  });
  assert.ok(Buffer.isBuffer(result.buffer));
  assert.ok(result.buffer.subarray(0, 8).equals(PNG_SIGNATURE));
  assert.equal(result.mimeType, 'image/png');
});

test('requestImage converts returned image data to a Buffer with its MIME type', async () => {
  const ai = fakeClient({
    status: 'completed',
    output_image: { data: PNG_BASE64, mime_type: 'image/png' },
  });

  const result = await requestImage(ai, {
    model: DEFAULT_IMAGE_MODEL,
    prompt: 'x',
    aspectRatio: '1:1',
    imageSize: '1K',
  });

  assert.equal(result.buffer.byteLength, Buffer.from(PNG_BASE64, 'base64').byteLength);
  assert.equal(result.model, DEFAULT_IMAGE_MODEL);
  assert.equal(result.imageSize, '1K');
});

test('missing image output is mapped to a safe NO_IMAGE_RETURNED error', async () => {
  for (const response of [{ status: 'completed' }, { status: 'completed', output_image: null }, { status: 'completed', output_image: { data: '' } }]) {
    await assert.rejects(
      requestImage(fakeClient(response), {
        model: DEFAULT_IMAGE_MODEL,
        prompt: 'x',
        aspectRatio: '16:9',
        imageSize: '1K',
      }),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.status, 502);
        assert.equal(error.code, 'NO_IMAGE_RETURNED');
        assert.doesNotMatch(error.message, /base64|output_image/i);
        return true;
      },
    );
  }
});

test('unexpected image MIME type is rejected', async () => {
  const ai = fakeClient({ status: 'completed', output_image: { data: PNG_BASE64, mime_type: 'application/pdf' } });

  await assert.rejects(
    requestImage(ai, { model: DEFAULT_IMAGE_MODEL, prompt: 'x', aspectRatio: '16:9', imageSize: '1K' }),
    (error) => error instanceof ApiError && error.code === 'NO_IMAGE_RETURNED' && error.status === 502,
  );
});

test('failed interaction statuses map to PROMPT_BLOCKED or GENERATION_INCOMPLETE', async () => {
  await assert.rejects(
    requestImage(fakeClient({ status: 'failed', errors: [{ message: 'blocked by safety policy' }] }), {
      model: DEFAULT_IMAGE_MODEL,
      prompt: 'x',
      aspectRatio: '16:9',
      imageSize: '1K',
    }),
    (error) => error.status === 422 && error.code === 'PROMPT_BLOCKED',
  );

  await assert.rejects(
    requestImage(fakeClient({ status: 'incomplete' }), {
      model: DEFAULT_IMAGE_MODEL,
      prompt: 'x',
      aspectRatio: '16:9',
      imageSize: '1K',
    }),
    (error) => error.status === 502 && error.code === 'GENERATION_INCOMPLETE',
  );
});

test('provider errors map to stable, non-leaking API errors', () => {
  const map = (error) => translateGeminiError(error);

  const unauthorized = map(Object.assign(new Error('invalid key sk-secret'), { status: 401 }));
  assert.equal(unauthorized.status, 502);
  assert.equal(unauthorized.code, 'AI_AUTH_FAILED');
  assert.doesNotMatch(unauthorized.message, /sk-secret/);

  assert.equal(map(Object.assign(new Error('model not found'), { status: 404 })).code, 'MODEL_UNAVAILABLE');
  assert.equal(map(Object.assign(new Error('rate limited'), { status: 429 })).code, 'AI_RATE_LIMITED');
  assert.equal(map(Object.assign(new Error('boom'), { status: 500 })).code, 'AI_UNAVAILABLE');
  assert.equal(map(Object.assign(new Error('timed out'), { status: 504 })).code, 'AI_TIMEOUT');
  assert.equal(
    map(Object.assign(new Error('requested image_size is not supported'), { status: 400 })).code,
    'UNSUPPORTED_IMAGE_SIZE',
  );
  assert.equal(
    map(Object.assign(new Error('blocked by safety filters'), { status: 400 })).code,
    'PROMPT_BLOCKED',
  );
  assert.equal(
    map(Object.assign(new Error('Your quota is exhausted'), { status: 403 })).code,
    'AI_BILLING',
  );
  assert.equal(map(new Error('quota exceeded')).code, 'AI_BILLING');

  const existing = new ApiError(422, 'PROMPT_BLOCKED', 'safe');
  assert.equal(map(existing), existing);
});
