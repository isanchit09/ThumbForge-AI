/**
 * Shared generation catalog.
 *
 * Single source of truth for the options a user can pick in the Studio and for
 * the art direction the server sends to Gemini. Imported by both the React
 * client and the Express API so the two can never drift apart.
 */

export const LIMITS = {
  titleMin: 3,
  titleMax: 80,
  promptMin: 10,
  promptMax: 600,
  thumbnailsPerUser: 200,
};

export const ASPECT_RATIOS = [
  {
    id: '16:9',
    name: 'YouTube',
    width: 1280,
    height: 720,
    hint: 'The classic widescreen thumbnail',
  },
  {
    id: '9:16',
    name: 'Shorts',
    width: 720,
    height: 1280,
    hint: 'Vertical cover for Shorts',
  },
  {
    id: '1:1',
    name: 'Square',
    width: 1024,
    height: 1024,
    hint: 'Community posts and feeds',
  },
  {
    id: '4:3',
    name: 'Classic',
    width: 1024,
    height: 768,
    hint: 'Retro widescreen and embedded players',
  },
];

export const PALETTES = [
  {
    id: 'ember',
    name: 'Ember',
    colors: ['#FF5A1F', '#FFD166', '#141014'],
    direction: 'molten orange and warm gold on near-black charcoal',
  },
  {
    id: 'cyber',
    name: 'Neon Cyber',
    colors: ['#22D3EE', '#A855F7', '#0B1020'],
    direction: 'electric cyan and ultraviolet neon glow on deep navy',
  },
  {
    id: 'gold',
    name: 'Gold Rush',
    colors: ['#F7B500', '#FFF3C4', '#1A1206'],
    direction: 'rich gold and cream highlights on dark espresso brown',
  },
  {
    id: 'mono',
    name: 'Mono Slate',
    colors: ['#F4F4F5', '#7DD3FC', '#0A0A0B'],
    direction: 'high-contrast monochrome with a single icy blue accent',
  },
  {
    id: 'forest',
    name: 'Forest Pop',
    colors: ['#22C55E', '#F0FDF4', '#052E16'],
    direction: 'vivid lime green and off-white on deep forest green',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    colors: ['#F43F5E', '#FB923C', '#1F0A13'],
    direction: 'magenta to tangerine gradient over a plum backdrop',
  },
];

export const STYLES = [
  {
    id: 'cinematic',
    name: 'Cinematic',
    tagline: 'Film still, dramatic light',
    direction:
      'cinematic film still, anamorphic lens, dramatic rim lighting, shallow depth of field, volumetric haze',
  },
  {
    id: 'photoreal',
    name: 'Photographic',
    tagline: 'Editorial photo realism',
    direction:
      'hyper-real editorial photograph, 85mm lens, crisp focus, professional studio lighting, true-to-life textures',
  },
  {
    id: '3d',
    name: '3D Render',
    tagline: 'Glossy cinematic CGI',
    direction:
      'polished 3D render, octane-style global illumination, soft studio reflections, clean geometry, subtle depth of field',
  },
  {
    id: 'bold-graphic',
    name: 'Bold Graphic',
    tagline: 'Poster-print punch',
    direction:
      'bold vector poster graphic, thick shapes, halftone texture, screen-print energy, aggressive negative space',
  },
  {
    id: 'illustration',
    name: 'Illustration',
    tagline: 'Painterly digital art',
    direction:
      'expressive digital painting, visible brushwork, stylised proportions, rich colour blending',
  },
  {
    id: 'retro',
    name: 'Retro Print',
    tagline: 'Vintage magazine grain',
    direction:
      'retro 1970s print ad, grainy paper texture, slightly faded inks, chunky type, warm film cast',
  },
  {
    id: 'anime',
    name: 'Anime',
    tagline: 'Cel-shaded energy',
    direction:
      'modern anime key visual, crisp cel shading, dynamic speed lines, glowing highlights, expressive eyes',
  },
  {
    id: 'minimal',
    name: 'Minimal Product',
    tagline: 'Clean studio object',
    direction:
      'minimal product photography, seamless studio backdrop, soft gradient light, immaculate detail, generous negative space',
  },
];

export const NICHES = [
  'Technology',
  'Gaming',
  'Education',
  'Business',
  'Vlog',
  'Fitness',
  'Food',
  'Other',
];

export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
export const isHexColor = (value) => typeof value === 'string' && HEX_COLOR_PATTERN.test(value);

export const RESOLUTIONS = [
  { id: '1K', name: 'Standard', detail: '1K · fast', note: 'Great for drafting' },
  { id: '2K', name: 'High', detail: '2K · sharp', note: 'Best all-rounder' },
  { id: '4K', name: 'Ultra', detail: '4K · max', note: 'Print-grade detail' },
];

export const DEFAULT_SELECTION = {
  aspectRatio: '16:9',
  palette: 'cyber',
  style: 'cinematic',
  resolution: '1K',
};

const byId = (list, id) => list.find((item) => item.id === id);

export const findAspectRatio = (id) => byId(ASPECT_RATIOS, id);
export const findPalette = (id) => byId(PALETTES, id);
export const findStyle = (id) => byId(STYLES, id);
export const findResolution = (id) => byId(RESOLUTIONS, id);

export const ASPECT_RATIO_IDS = ASPECT_RATIOS.map((r) => r.id);
export const PALETTE_IDS = PALETTES.map((p) => p.id);
export const STYLE_IDS = STYLES.map((s) => s.id);
export const RESOLUTION_IDS = RESOLUTIONS.map((r) => r.id);
