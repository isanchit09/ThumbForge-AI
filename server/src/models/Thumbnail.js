import mongoose from 'mongoose';
import {
  ASPECT_RATIO_IDS,
  PALETTE_IDS,
  RESOLUTION_IDS,
  STYLE_IDS,
} from '../../../shared/catalog.js';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const optionalHex = () => ({
  type: String,
  default: '',
  validate: {
    validator: (value) => value === '' || HEX_COLOR.test(value),
    message: 'Colours must be hex values such as #FF5A1F.',
  },
});

/**
 * A generated thumbnail.
 *
 * `imageUrl` is the Cloudinary `secure_url` in production. The local development
 * driver stores the authenticated API image route there instead.
 * `cloudinaryPublicId` is the Cloudinary public id (the local file key in dev).
 *
 * Ownership is always scoped by the authenticated `user` ObjectId; no client
 * supplied user id is ever written or queried.
 */
const thumbnailSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    prompt: { type: String, required: true, trim: true, maxlength: 600 },
    category: { type: String, trim: true, maxlength: 60, default: '' },
    style: { type: String, required: true, enum: STYLE_IDS },
    aspectRatio: { type: String, required: true, enum: ASPECT_RATIO_IDS },
    colors: {
      palette: { type: String, required: true, enum: PALETTE_IDS },
      primary: optionalHex(),
      accent: optionalHex(),
    },
    imageSize: { type: String, required: true, enum: RESOLUTION_IDS },
    imageUrl: { type: String, required: true, trim: true },
    cloudinaryPublicId: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    byteSize: { type: Number, required: true, min: 0 },
    model: { type: String, required: true },
    storageProvider: { type: String, enum: ['cloudinary', 'local'], required: true },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.user;
        delete ret.cloudinaryPublicId;
        delete ret.storageProvider;
        return ret;
      },
    },
  },
);

// Newest-first gallery for one user, and an efficient count/ownership filter.
thumbnailSchema.index({ user: 1, createdAt: -1 });

thumbnailSchema.methods.toPublic = function toPublic() {
  const publicId = this._id.toString();

  return {
    id: publicId,
    title: this.title,
    prompt: this.prompt,
    category: this.category || '',
    style: this.style,
    aspectRatio: this.aspectRatio,
    colors: {
      palette: this.colors?.palette || '',
      primary: this.colors?.primary || '',
      accent: this.colors?.accent || '',
    },
    imageSize: this.imageSize,
    model: this.model,
    mimeType: this.mimeType,
    width: this.width,
    height: this.height,
    byteSize: this.byteSize,
    imageUrl: `/api/thumbnails/${publicId}/image`,
    downloadUrl: `/api/thumbnails/${publicId}/download`,
    createdAt: this.createdAt,
  };
};

export const Thumbnail = mongoose.model('Thumbnail', thumbnailSchema);
