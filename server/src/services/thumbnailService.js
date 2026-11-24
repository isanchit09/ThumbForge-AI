import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Thumbnail } from '../models/Thumbnail.js';
import { ApiError } from '../utils/ApiError.js';
import { buildThumbnailPrompt } from '../utils/thumbnailPrompt.js';
import { readImageDimensions } from '../utils/imageDimensions.js';
import { generateThumbnailImage } from './gemini.js';
import { removeStoredImage, saveGeneratedImage } from './storage/index.js';

const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 60;

function clampInteger(value, fallback, min, max) {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/**
 * Resolve a thumbnail by id, scoped to the authenticated user. Invalid ids and
 * other users' thumbnails deliberately return the same 404.
 */
export async function getOwnedThumbnail(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.notFound('That thumbnail does not exist in your gallery.');
  }

  const thumbnail = await Thumbnail.findOne({ _id: id, user: userId });
  if (!thumbnail) {
    throw ApiError.notFound('That thumbnail does not exist in your gallery.');
  }

  return thumbnail;
}

export async function createThumbnailForUser({ userId, input }) {
  const { title, prompt, aspectRatio, palette, style, niche, customColors } = input;
  const imageSize = input.resolution || env.geminiImageSize;
  const category = niche?.trim() || '';
  const colors = {
    palette,
    primary: customColors?.primary || '',
    accent: customColors?.accent || '',
  };

  const total = await Thumbnail.countDocuments({ user: userId });
  if (total >= env.maxThumbnailsPerUser) {
    throw new ApiError(
      409,
      'GALLERY_FULL',
      `Your gallery holds ${env.maxThumbnailsPerUser} thumbnails. Delete a few before generating more.`,
    );
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const generatedToday = await Thumbnail.countDocuments({
    user: userId,
    createdAt: { $gte: startOfDay },
  });

  if (generatedToday >= env.generateDailyLimit) {
    throw new ApiError(
      429,
      'GENERATION_QUOTA_REACHED',
      `You have generated ${env.generateDailyLimit} thumbnails today. Your limit resets at midnight UTC.`,
    );
  }

  const artDirection = buildThumbnailPrompt({
    title,
    prompt,
    aspectRatio,
    palette,
    style,
    niche,
    customColors,
  });
  const startedAt = Date.now();
  const image = await generateThumbnailImage({
    prompt: artDirection,
    title,
    aspectRatio,
    palette,
    resolution: imageSize,
  });
  const durationMs = Date.now() - startedAt;

  const id = new mongoose.Types.ObjectId();
  const stored = await saveGeneratedImage(image.buffer, {
    id: id.toString(),
    mimeType: image.mimeType,
  });
  const dimensions = readImageDimensions(image.buffer);

  let thumbnail;
  try {
    thumbnail = await Thumbnail.create({
      _id: id,
      user: userId,
      title,
      prompt,
      aspectRatio,
      category,
      colors,
      style,
      imageSize,
      model: image.model,
      mimeType: image.mimeType,
      width: stored.width ?? dimensions.width,
      height: stored.height ?? dimensions.height,
      byteSize: image.buffer.byteLength,
      imageUrl: stored.url || `/api/thumbnails/${id.toString()}/image`,
      cloudinaryPublicId: stored.key,
      storageProvider: stored.provider,
    });
  } catch (error) {
    // The upload succeeded but metadata failed: clean up the orphaned asset.
    await removeStoredImage({
      id: id.toString(),
      provider: stored.provider,
      cloudinaryPublicId: stored.key,
    });
    throw error;
  }

  return {
    thumbnail,
    storage: stored.provider,
    meta: {
      model: image.model,
      imageSize: image.imageSize,
      durationMs,
      note: image.note,
    },
  };
}

export async function listThumbnailsForUser(userId, query = {}) {
  const page = clampInteger(query.page, 1, 1, 10_000);
  const limit = clampInteger(query.limit, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);

  const [thumbnails, total] = await Promise.all([
    Thumbnail.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Thumbnail.countDocuments({ user: userId }),
  ]);

  return {
    thumbnails: thumbnails.map((thumbnail) => thumbnail.toPublic()),
    total,
    page,
    limit,
    hasMore: page * limit < total,
  };
}

export async function deleteThumbnailForUser(userId, id) {
  const thumbnail = await getOwnedThumbnail(userId, id);

  // Remove MongoDB metadata first so the gallery entry disappears even if the
  // remote cleanup fails; removeStoredImage logs and swallows that failure.
  await thumbnail.deleteOne();
  await removeStoredImage(thumbnail);

  return thumbnail;
}
