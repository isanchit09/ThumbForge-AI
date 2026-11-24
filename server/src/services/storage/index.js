import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { ApiError } from '../../utils/ApiError.js';
import { cloudinaryDriver } from './cloudinaryDriver.js';
import { localDriver } from './localDriver.js';

const drivers = {
  cloudinary: cloudinaryDriver,
  local: localDriver,
};

export function activeStorage() {
  return drivers[env.storageDriver];
}

export function storageStatus() {
  return {
    driver: env.storageDriver,
    delivery: env.storageDriver === 'cloudinary' ? env.cloudinary.delivery : 'local-disk',
  };
}

export async function saveGeneratedImage(buffer, meta) {
  try {
    return await activeStorage().save(buffer, meta);
  } catch (error) {
    logger.error({ err: error, driver: env.storageDriver }, 'Image storage upload failed');
    throw new ApiError(
      502,
      'STORAGE_FAILED',
      'The image was generated but could not be stored. Check the storage configuration and try again.',
    );
  }
}

export async function removeStoredImage(thumbnail) {
  try {
    await activeStorage().remove(thumbnail.cloudinaryPublicId);
  } catch (error) {
    // A missing or already-deleted remote asset must never block removing the
    // database record; log it so Cloudinary cleanup can be investigated.
    logger.warn(
      {
        err: error,
        thumbnailId: thumbnail.id,
        provider: thumbnail.storageProvider ?? thumbnail.provider,
        publicId: thumbnail.cloudinaryPublicId,
      },
      'Could not remove stored image file',
    );
  }
}

export function downloadFilename(thumbnail) {
  const extension =
    thumbnail.mimeType === 'image/jpeg' ? 'jpg' : thumbnail.mimeType === 'image/webp' ? 'webp' : 'png';
  const slug =
    thumbnail.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'thumbnail';

  return `thumbforge-${slug}.${extension}`;
}

/**
 * Resolve how the API should serve a stored thumbnail: a redirect to a signed
 * Cloudinary URL, or a local file path.
 */
export async function resolveDelivery(thumbnail, { download = false } = {}) {
  const filename = downloadFilename(thumbnail);

  if (thumbnail.storageProvider === 'cloudinary') {
    return {
      redirectUrl: cloudinaryDriver.deliveryUrl(thumbnail.cloudinaryPublicId, { download, filename }),
      filename,
    };
  }

  if (!(await localDriver.exists(thumbnail.cloudinaryPublicId))) {
    throw new ApiError(
      410,
      'IMAGE_MISSING',
      'The image file for this thumbnail is no longer on the server. Delete the entry and generate it again.',
    );
  }

  return { filePath: localDriver.pathFor(thumbnail.cloudinaryPublicId), filename };
}
