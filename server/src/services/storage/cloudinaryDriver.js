import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env.js';

const { cloudName, apiKey, apiSecret, folder, delivery } = env.cloudinary;
const RESOURCE_TYPE = 'image';

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

export const cloudinaryDriver = {
  provider: 'cloudinary',

  /**
   * Upload a generated image buffer. `authenticated` delivery type keeps the
   * asset (and every derived version) private: it can only be fetched through a
   * signed URL generated here on the server.
   */
  async save(buffer, { id }) {
    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: id,
          resource_type: RESOURCE_TYPE,
          type: delivery,
          overwrite: false,
          invalidate: true,
        },
        (error, result) => (error ? reject(error) : resolve(result)),
      );

      stream.end(buffer);
    });

    return {
      provider: 'cloudinary',
      key: uploaded.public_id,
      url: uploaded.secure_url,
      bytes: uploaded.bytes,
      width: uploaded.width,
      height: uploaded.height,
      format: uploaded.format,
    };
  },

  /** Signed delivery URL. Expires with the signature? Cloudinary's SDK signature is stable. */
  deliveryUrl(key, { download = false, filename = 'thumbnail.png' } = {}) {
    return cloudinary.url(key, {
      resource_type: RESOURCE_TYPE,
      type: delivery,
      sign_url: true,
      secure: true,
      ...(download ? { flags: `attachment:${filename}` } : {}),
    });
  },

  async remove(key) {
    await cloudinary.uploader.destroy(key, {
      resource_type: RESOURCE_TYPE,
      type: delivery,
      invalidate: true,
    });
  },
};
