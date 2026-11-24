import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';

const EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

function pathFor(key) {
  return path.join(env.uploadDir, path.basename(key));
}

export const localDriver = {
  provider: 'local',

  async save(buffer, { id, mimeType }) {
    const key = `${id}.${EXTENSIONS[mimeType] ?? 'png'}`;
    await fs.mkdir(env.uploadDir, { recursive: true });
    await fs.writeFile(pathFor(key), buffer, { mode: 0o600 });
    return {
      provider: 'local',
      key,
      bytes: buffer.byteLength,
      url: `/api/thumbnails/${id}/image`,
    };
  },

  async exists(key) {
    try {
      await fs.access(pathFor(key));
      return true;
    } catch {
      return false;
    }
  },

  async remove(key) {
    try {
      await fs.unlink(pathFor(key));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  },

  pathFor,
};
