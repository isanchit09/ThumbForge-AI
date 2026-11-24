import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { findAspectRatio, findPalette, findStyle } from '@shared/catalog.js';
import { formatBytes } from '../../utils/format.js';
import { Button } from '../common/Button.jsx';

const STAGES = [
  'Reading the brief',
  'Blocking out the composition',
  'Rendering light and texture',
  'Setting the headline type',
  'Polishing the final frame',
];

const TIPS = [
  ['01', 'One subject, one emotion. Give the eye somewhere to land instantly.'],
  ['02', 'Four to six words in the headline. The rest is noise at feed size.'],
  ['03', 'Contrast sells the click — bright subject, dark edges, clean type.'],
];

function Setting({ label, value, swatch, title }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted">{label}</dt>
      <dd
        title={title ?? value}
        className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-medium text-muted-2"
      >
        {swatch ? (
          <span
            className="size-2.5 shrink-0 rounded-full ring-1 ring-white/20"
            style={{ background: swatch }}
            aria-hidden="true"
          />
        ) : null}
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}

function BusyOverlay({ stageMessage, elapsed }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 overflow-hidden bg-black/70 p-5 text-center backdrop-blur-[3px]">
      <span
        className="animate-scan absolute -left-[10%] -right-[10%] h-0.5 bg-gradient-to-r from-transparent via-ember-bright to-transparent shadow-[0_0_24px_2px_rgba(59,130,246,0.7)]"
        aria-hidden="true"
      />
      <Loader2 className="size-6 animate-spin text-ember" aria-hidden="true" />
      <p className="text-[13.5px] font-semibold" role="status">
        {stageMessage}…
      </p>
      <span className="text-[11.5px] tabular-nums text-muted">{elapsed}s elapsed</span>
    </div>
  );
}

export function PreviewStage({ studio, onDelete }) {
  const result = studio.result;
  const ratio = findAspectRatio(result?.aspectRatio ?? studio.selection.aspectRatio);
  const style = findStyle(result?.style ?? studio.selection.style);
  const palette = findPalette(result?.colors?.palette ?? studio.selection.palette);
  const resolution = result?.imageSize ?? studio.selection.resolution;
  const category = result ? result.category || 'Any' : studio.niche || 'Any';
  const customPrimary = result?.colors?.primary;
  const customAccent = result?.colors?.accent;
  const hasCustomColors = Boolean(customPrimary || customAccent);
  const swatch = hasCustomColors
    ? customPrimary || palette?.colors?.[0]
    : palette?.colors?.[0] ?? studio.customColors.primary;
  const colorsValue = hasCustomColors ? [customPrimary, customAccent].filter(Boolean).join(' / ') : 'Palette default';
  const stageMessage = STAGES[Math.min(Math.floor(studio.elapsed / 6), STAGES.length - 1)];
  const isPortrait = ratio.height > ratio.width;
  const downloadHref = result ? result.downloadUrl || result.imageUrl : undefined;

  return (
    <section aria-label="Preview" className="min-w-0">
      <div className="surface flex flex-col gap-4 p-4 sm:p-5 xl:sticky xl:top-6">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{result ? 'Latest render' : 'Live canvas'}</span>
          <span className="text-[11.5px] tabular-nums text-muted">
            {ratio.width}×{ratio.height} · {resolution}
          </span>
        </div>

        <div className="flex justify-center">
          <div
            className="relative w-full overflow-hidden rounded-[14px] border border-white/10 bg-[#050810]"
            style={{
              aspectRatio: `${ratio.width} / ${ratio.height}`,
              maxWidth: isPortrait ? `calc(58vh * ${ratio.width} / ${ratio.height})` : '100%',
            }}
          >
            {result ? (
              <img
                src={result.imageUrl}
                alt={`Generated thumbnail: ${result.title}`}
                className="animate-fade-in absolute inset-0 size-full object-cover"
              />
            ) : (
              <>
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `radial-gradient(120% 95% at 72% 82%, ${palette.colors[0]} 0%, transparent 58%), radial-gradient(85% 80% at 18% 8%, ${palette.colors[1]} 0%, transparent 55%), linear-gradient(160deg, ${palette.colors[2]} 0%, #03060c 72%)`,
                  }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 opacity-60"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(115deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 26px)',
                  }}
                  aria-hidden="true"
                />
                <div className="absolute inset-0 flex flex-col justify-end gap-2 bg-gradient-to-t from-black/60 to-transparent p-[clamp(14px,4%,30px)]">
                  <p className="max-w-[92%] font-display text-[clamp(1.1rem,3.2vw,2.5rem)] font-bold uppercase leading-[0.98] tracking-[-0.025em] [overflow-wrap:anywhere] [text-wrap:balance] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
                    {studio.title.trim() || 'Your headline here'}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                    {style.name} · {palette.name}
                  </p>
                </div>
              </>
            )}

            {studio.busy ? <BusyOverlay stageMessage={stageMessage} elapsed={studio.elapsed} /> : null}
          </div>
        </div>

        {result ? (
          <p
            className="flex items-start gap-2 rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/10 px-3 py-2 text-[12.5px] text-[#bbf7d0]"
            role="status"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Render complete in{' '}
              {studio.meta?.durationMs ? `${(studio.meta.durationMs / 1000).toFixed(1)}s` : 'a moment'} · saved to
              your gallery
              {result.byteSize ? ` · ${formatBytes(result.byteSize)} ${result.mimeType?.split('/')[1]?.toUpperCase() ?? ''}` : ''}
              .
            </span>
          </p>
        ) : null}

        <dl
          aria-label={result ? 'Settings used for this render' : 'Current settings'}
          className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 sm:grid-cols-3"
        >
          <Setting label="Format" value={`${ratio.id} · ${ratio.name}`} />
          <Setting label="Image size" value={resolution} />
          <Setting label="Style" value={style?.name ?? '—'} />
          <Setting label="Palette" value={palette?.name ?? '—'} swatch={swatch} />
          <Setting label="Category" value={category} />
          <Setting
            label="Colours"
            value={colorsValue}
            swatch={hasCustomColors ? customAccent || customPrimary : undefined}
            title={colorsValue}
          />
        </dl>

        {result ? (
          <>
            {studio.resultDirty ? (
              <p className="rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-[12px] text-amber-100">
                You changed the settings after this render. Regenerate to apply them.
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button as="a" href={downloadHref} download rel="noreferrer">
                <Download className="size-4" /> Download image
              </Button>
              <Button
                variant="ghost"
                onClick={studio.generate}
                disabled={studio.busy}
                loading={studio.busy}
              >
                <RotateCcw className="size-4" /> Regenerate
              </Button>
              <Button as={Link} to="/gallery" variant="ghost">
                View in gallery
              </Button>
              <Button variant="dangerGhost" onClick={onDelete} disabled={studio.busy}>
                <Trash2 className="size-4" /> Delete
              </Button>
            </div>

            {studio.meta?.note ? <p className="text-xs text-muted">{studio.meta.note}</p> : null}
            <p className="text-xs text-muted">
              AI-rendered type can occasionally misspell a word. If the headline looks off, adjust the
              title and generate again.
            </p>
          </>
        ) : (
          <div className="border-t border-line pt-4">
            <h2 className="mb-2.5 text-sm font-semibold">What makes a thumbnail work</h2>
            <ul className="flex flex-col gap-2.5">
              {TIPS.map(([number, text]) => (
                <li key={number} className="flex gap-3 text-[12.5px] leading-relaxed text-muted">
                  <span className="pt-0.5 font-display text-[10.5px] font-semibold tracking-[0.08em] text-ember-bright">
                    {number}
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
