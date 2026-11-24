import { findAspectRatio, findPalette, findStyle } from '../../../shared/catalog.js';

/**
 * Turn the user's idea into a precise art-direction brief for the image model.
 * Thumbnails are a communication problem first: one focal subject, one short
 * headline, and contrast that survives at 320px wide.
 */
export function buildThumbnailPrompt({ title, prompt, aspectRatio, palette, style, niche, customColors }) {
  const ratio = findAspectRatio(aspectRatio);
  const paletteSpec = findPalette(palette);
  const styleSpec = findStyle(style);
  const headline = title.trim();

  const format =
    aspectRatio === '16:9'
      ? 'YouTube thumbnail in 16:9 widescreen format'
      : aspectRatio === '9:16'
        ? 'YouTube Shorts cover in 9:16 vertical format'
        : `${ratio.name} social cover in ${aspectRatio} format`;

  const placement = {
    '16:9': 'Place the headline in the lower third or along one side, weighted away from the subject.',
    '9:16': 'Stack the headline in the upper third and keep the subject in the lower two thirds.',
    '1:1': 'Centre the headline, leaving a safe margin on every edge for square cropping.',
    '4:3': 'Place the headline in the lower third with a clear safe margin.',
  }[aspectRatio] ?? 'Place the headline with a clear safe margin from every edge.';

  const nicheLine = niche?.trim()
    ? `AUDIENCE & NICHE: For ${niche.trim()} viewers. Use visual shorthand this audience recognises instantly.`
    : '';

  const custom = customColors?.primary && customColors?.accent ? customColors : null;
  const paletteLine = custom
    ? `COLOR PALETTE: Build the scene from exactly these two colours — primary ${custom.primary}, accent ${custom.accent} — with dark neutrals for contrast. Keep the palette tight and deliberate.`
    : `COLOR PALETTE: ${paletteSpec.direction}. Anchor colours: ${paletteSpec.colors.join(', ')}. Keep the palette cohesive with strong separation between the subject and the background.`;

  return [
    `Design a scroll-stopping ${format}.`,
    '',
    `HEADLINE TEXT: Render exactly this headline: "${headline}". Use bold, confident display type integrated into the artwork. Reproduce every word and character exactly — do not shorten, translate, add or replace words. Keep it large enough to read at 320 pixels wide.`,
    `SUBJECT AND SCENE: ${prompt.trim()}`,
    nicheLine,
    `VISUAL STYLE: ${styleSpec.direction}.`,
    paletteLine,
    `COMPOSITION: ${placement} One unmistakable focal point, dramatic depth, clean silhouette readable in under a second, no clutter in the corners.`,
    `QUALITY: Ultra-sharp, high dynamic range, professional colour grade, crisp edges, subtle depth cues. No border, no frame, no watermark, no logo, no signature, no UI chrome, no extra words, no gibberish lettering, no duplicated text.`,
  ]
    .filter(Boolean)
    .join('\n');
}
