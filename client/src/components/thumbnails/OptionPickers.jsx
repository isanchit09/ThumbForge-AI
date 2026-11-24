import { Check } from 'lucide-react';
import { ASPECT_RATIOS, NICHES, PALETTES, RESOLUTIONS, STYLES } from '@shared/catalog.js';
import { cn } from '../../utils/cn.js';

const selectedClass = 'border-ember/60 bg-ember/10 shadow-[inset_0_0_0_1px_rgba(59,130,246,0.18)]';
const idleClass = 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.045]';

export function RatioPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
      {ASPECT_RATIOS.map((option) => {
        const selected = value === option.id;
        return (
          <label
            key={option.id}
            title={option.hint}
            className={cn(
              'relative flex cursor-pointer flex-col gap-1.5 rounded-[13px] border p-3 transition',
              selected ? selectedClass : idleClass,
            )}
          >
            <input
              type="radio"
              name="aspectRatio"
              value={option.id}
              checked={selected}
              onChange={() => onChange(option.id)}
              className="sr-only"
            />
            <span
              className={cn(
                'block h-[22px] rounded-[4px] border-[1.5px]',
                selected ? 'border-ember bg-ember/15' : 'border-muted-2',
              )}
              style={{ aspectRatio: `${option.width} / ${option.height}` }}
              aria-hidden="true"
            />
            <span className="text-[12.5px] font-semibold tabular-nums">{option.id}</span>
            <span className="text-[10.5px] leading-tight text-muted">{option.name}</span>
          </label>
        );
      })}
    </div>
  );
}

export function NichePicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {['', ...NICHES].map((option) => {
        const selected = value === option;
        return (
          <button
            key={option || 'any'}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[12px] font-medium transition',
              selected
                ? 'border-ember/60 bg-ember/15 text-white'
                : 'border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-white',
            )}
          >
            {option || 'Any'}
          </button>
        );
      })}
    </div>
  );
}

export function PalettePicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {PALETTES.map((option) => {
        const selected = value === option.id;
        return (
          <label
            key={option.id}
            className={cn(
              'relative flex cursor-pointer flex-row items-center gap-2.5 rounded-[13px] border p-2.5 transition',
              selected ? selectedClass : idleClass,
            )}
          >
            <input
              type="radio"
              name="palette"
              value={option.id}
              checked={selected}
              onChange={() => onChange(option.id)}
              className="sr-only"
            />
            <span className="flex shrink-0" aria-hidden="true">
              {option.colors.map((color) => (
                <span
                  key={color}
                  className="-ml-1 size-4 rounded-full border-[1.5px] border-[#050810] first:ml-0"
                  style={{ background: color }}
                />
              ))}
            </span>
            <span className="truncate text-[12.5px] font-medium">{option.name}</span>
            {selected ? <Check className="ml-auto size-3.5 shrink-0 text-ember" /> : null}
          </label>
        );
      })}
    </div>
  );
}

export function StylePicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {STYLES.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              'flex flex-col gap-0.5 rounded-xl border px-3 py-2.5 text-left transition',
              selected ? selectedClass : idleClass,
            )}
          >
            <span className="text-[12.5px] font-semibold">{option.name}</span>
            <span className="text-[10.5px] leading-tight text-muted">{option.tagline}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ResolutionPicker({ value, onChange, supportedSizes }) {
  const options = supportedSizes?.length
    ? RESOLUTIONS.filter((option) => supportedSizes.includes(option.id))
    : RESOLUTIONS;

  return (
    <div className="grid grid-cols-3 gap-1 rounded-[14px] border border-line bg-black/50 p-1">
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-[10px] border px-1.5 py-2 transition',
              selected
                ? 'border-line-strong bg-panel-3 text-white shadow-[0_6px_16px_-10px_rgba(0,0,0,0.9)]'
                : 'border-transparent text-muted hover:text-white',
            )}
          >
            <span className="text-[12.5px] font-semibold">{option.name}</span>
            <span className="text-[10px] text-muted">{option.detail}</span>
          </button>
        );
      })}
    </div>
  );
}
