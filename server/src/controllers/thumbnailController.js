import {
  createThumbnailForUser,
  deleteThumbnailForUser,
  getOwnedThumbnail,
  listThumbnailsForUser,
} from '../services/thumbnailService.js';
import { resolveDelivery } from '../services/storage/index.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function generate(req, res) {
  const { thumbnail, meta, storage } = await createThumbnailForUser({
    userId: req.user._id,
    input: req.body,
  });

  req.log.info(
    {
      thumbnailId: thumbnail.id,
      model: meta.model,
      storage,
      durationMs: meta.durationMs,
    },
    'thumbnail generated',
  );

  return sendSuccess(res, {
    status: 201,
    message: 'Thumbnail generated and saved to your gallery.',
    data: { thumbnail: thumbnail.toPublic(), meta },
  });
}

export async function list(req, res) {
  const data = await listThumbnailsForUser(req.user._id, req.validatedQuery ?? req.query);
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { message: 'Gallery loaded.', data });
}

export async function getOne(req, res) {
  const thumbnail = await getOwnedThumbnail(req.user._id, req.params.id);
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, {
    message: 'Thumbnail loaded.',
    data: { thumbnail: thumbnail.toPublic() },
  });
}

export async function getImage(req, res) {
  const thumbnail = await getOwnedThumbnail(req.user._id, req.params.id);
  const delivery = await resolveDelivery(thumbnail);

  if (delivery.redirectUrl) {
    res.set('Cache-Control', 'private, max-age=300');
    return res.redirect(302, delivery.redirectUrl);
  }

  res.type(thumbnail.mimeType);
  res.set('Cache-Control', 'private, max-age=31536000, immutable');
  return res.sendFile(delivery.filePath);
}

export async function download(req, res) {
  const thumbnail = await getOwnedThumbnail(req.user._id, req.params.id);
  const delivery = await resolveDelivery(thumbnail, { download: true });

  if (delivery.redirectUrl) {
    return res.redirect(302, delivery.redirectUrl);
  }

  return res.download(delivery.filePath, delivery.filename);
}

export async function remove(req, res) {
  const thumbnail = await deleteThumbnailForUser(req.user._id, req.params.id);
  req.log.info({ thumbnailId: thumbnail.id }, 'thumbnail deleted');

  return sendSuccess(res, {
    message: 'Thumbnail deleted.',
    data: { id: thumbnail.id },
  });
}
