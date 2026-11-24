import zlib from 'node:zlib';
import { findAspectRatio, findPalette } from '../../../shared/catalog.js';

/**
 * Minimal PNG encoder used only by GEMINI_MOCK_IMAGES (local development and
 * smoke tests). It produces a real, valid PNG so the full upload, storage and
 * serving pipeline can be exercised without spending Gemini credits.
 */
export function renderPlaceholderPng({ aspectRatio, palette, resolution }) {
  const targetLongEdge = { '1K': 1280, '2K': 2560, '4K': 3840 }[resolution] ?? 1280;
  const ratio = findAspectRatio(aspectRatio) ?? findAspectRatio('16:9');
  const isWide = ratio.width >= ratio.height;
  const width = isWide ? targetLongEdge : Math.round((targetLongEdge * ratio.width) / ratio.height);
  const height = isWide ? Math.round((targetLongEdge * ratio.height) / ratio.width) : targetLongEdge;

  const colors = (findPalette(palette) ?? findPalette('ember')).colors.map(hexToRgb);
  const [primary, accent, base] = colors;

  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  const bandCentre = height * 0.68;

  for (let y = 0; y < height; y += 1) {
    raw[offset] = 0; // filter type: none
    offset += 1;

    const v = y / (height - 1 || 1);
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1 || 1);
      const glow = Math.max(0, 1 - Math.hypot(u - 0.68, (y - bandCentre) / height) * 2.1) ** 2;
      const t = Math.min(1, v * 0.85 + glow * 0.55);

      raw[offset] = Math.round(base[0] + (primary[0] - base[0]) * t + accent[0] * glow * 0.12);
      raw[offset + 1] = Math.round(base[1] + (primary[1] - base[1]) * t + accent[1] * glow * 0.12);
      raw[offset + 2] = Math.round(base[2] + (primary[2] - base[2]) * t + accent[2] * glow * 0.12);
      offset += 3;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData) >>> 0, 0);
  return Buffer.concat([length, typeAndData, crc]);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}
