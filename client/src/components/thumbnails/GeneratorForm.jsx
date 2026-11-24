import { Sparkles, Wand2 } from 'lucide-react';
import { LIMITS, RESOLUTIONS } from '@shared/catalog.js';
import { cn } from '../../utils/cn.js';
import { Button } from '../common/Button.jsx';
import { Field, Input, Textarea } from '../common/Field.jsx';
import { NichePicker, PalettePicker, RatioPicker, ResolutionPicker, StylePicker } from './OptionPickers.jsx';
import { PRESETS } from '../../hooks/useStudio.js';

function Counter({ value, max }) {
  const ratio = value / max;
  return (
    <span
      className={cn(
        'text-[11.5px] tabular-nums',
        ratio >= 1 ? 'text-[#ff9a9d]' : ratio >= 0.9 ? 'text-amber-300' : 'text-muted',
      )}
      aria-live="polite"
    >
      {value}/{max}
    </span>
  );
}

export function GeneratorForm({ studio, supportedSizes }) {
  return (
    <form
      className="surface flex flex-col gap-5 p-5 sm:p-6"
      aria-busy={studio.busy}
      onSubmit={(event) => {
        event.preventDefault();
        if (studio.busy) return;
        studio.generate();
      }}
    >
      <div className="flex flex-col gap-2">
        <span className="text-[12.5px] font-semibold text-muted-2" id="presets-label">
          Start from a preset
        </span>
        <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1" role="group" aria-labelledby="presets-label">
          {PRESETS.map((preset) => {
            const selected = studio.activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => studio.applyPreset(preset)}
                className={cn(
                  'flex flex-col gap-0.5 rounded-xl border px-3 py-2.5 text-left transition',
                  selected
                    ? 'border-ember/60 bg-ember/10 text-white shadow-[inset_0_0_0_1px_rgba(59,130,246,0.18)]'
                    : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.045]',
                )}
              >
                <span className="text-[12.5px] font-semibold">{preset.name}</span>
                <span className="text-[10.5px] leading-tight text-muted">{preset.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Field
        label="Thumbnail title"
        htmlFor="title"
        hint="The headline burned into the artwork. Short and punchy wins."
        error={studio.fieldErrors.title}
        right={<Counter value={studio.title.length} max={LIMITS.titleMax} />}
      >
        <Input
          id="title"
          name="title"
          value={studio.title}
          maxLength={LIMITS.titleMax}
          placeholder="I Tested 7 AI Tools"
          autoComplete="off"
          required
          invalid={Boolean(studio.fieldErrors.title)}
          disabled={studio.busy}
          onChange={(event) => studio.setTitle(event.target.value)}
          onBlur={() => studio.validateField('title')}
        />
      </Field>

      <Field
        label="Creative prompt"
        htmlFor="prompt"
        error={studio.fieldErrors.prompt}
        right={<Counter value={studio.prompt.length} max={LIMITS.promptMax} />}
      >
        <Textarea
          id="prompt"
          name="prompt"
          rows={4}
          value={studio.prompt}
          maxLength={LIMITS.promptMax}
          placeholder="A determined creator at a glowing workstation, holographic interfaces floating around, drifting blue sparks"
          required
          invalid={Boolean(studio.fieldErrors.prompt)}
          disabled={studio.busy}
          onChange={(event) => studio.setPrompt(event.target.value)}
          onBlur={() => studio.validateField('prompt')}
        />
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">Subject, setting, mood — specifics beat adjectives.</p>
          <button
            type="button"
            onClick={studio.surpriseMe}
            disabled={studio.busy}
            className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-ember-bright transition hover:text-[#93c5fd] disabled:opacity-50"
          >
            <Wand2 className="size-3.5" /> Surprise me
          </button>
        </div>
      </Field>

      <fieldset className="flex min-w-0 flex-col gap-2" disabled={studio.busy}>
        <legend className="mb-2 text-[12.5px] font-semibold text-muted-2">
          Category <span className="font-normal text-muted">(optional)</span>
        </legend>
        <NichePicker value={studio.niche} onChange={studio.setNiche} />
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2" disabled={studio.busy}>
        <legend className="mb-2 text-[12.5px] font-semibold text-muted-2">Aspect ratio</legend>
        <RatioPicker value={studio.selection.aspectRatio} onChange={(id) => studio.setOption('aspectRatio', id)} />
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2" disabled={studio.busy}>
        <legend className="mb-2 text-[12.5px] font-semibold text-muted-2">Colour palette</legend>
        <PalettePicker value={studio.selection.palette} onChange={(id) => studio.setOption('palette', id)} />

        <div className="mt-1 rounded-[13px] border border-line bg-white/[0.02] p-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-medium text-muted-2">
            <input
              type="checkbox"
              checked={studio.useCustomColors}
              onChange={(event) => studio.setUseCustomColors(event.target.checked)}
              className="size-4 shrink-0 accent-[#2563eb]"
            />
            Override the palette with custom colours
          </label>

          {studio.useCustomColors ? (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                ['primary', 'Primary'],
                ['accent', 'Accent'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 rounded-lg border border-line bg-black/40 px-2 py-1.5">
                  <input
                    type="color"
                    value={studio.customColors[key]}
                    onChange={(event) =>
                      studio.setCustomColors((current) => ({ ...current, [key]: event.target.value }))
                    }
                    aria-label={`${label} colour`}
                    className="size-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="text-[10px] uppercase tracking-[0.1em] text-muted">{label}</span>
                    <span className="truncate font-mono text-[11px] uppercase text-muted-2">
                      {studio.customColors[key]}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2" disabled={studio.busy}>
        <legend className="mb-2 text-[12.5px] font-semibold text-muted-2">Visual style</legend>
        <StylePicker value={studio.selection.style} onChange={(id) => studio.setOption('style', id)} />
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2" disabled={studio.busy}>
        <legend className="mb-2 text-[12.5px] font-semibold text-muted-2">Image size</legend>
        <ResolutionPicker
          value={studio.selection.resolution}
          onChange={(id) => studio.setOption('resolution', id)}
          supportedSizes={supportedSizes}
        />
        {supportedSizes?.length && supportedSizes.length < RESOLUTIONS.length ? (
          <p className="text-[11px] text-muted">
            Your configured Gemini model supports {supportedSizes.join(', ')} output.
          </p>
        ) : null}
      </fieldset>

      {studio.error ? (
        <p
          className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-[13px] text-[#ffb4b6]"
          role="alert"
        >
          {studio.error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 pt-1">
        <Button type="submit" size="lg" loading={studio.busy} className="w-full">
          <Sparkles className="size-4" />
          {studio.busy
            ? 'Forging your thumbnail…'
            : studio.result
              ? 'Generate again'
              : 'Generate thumbnail'}
        </Button>
        <p className="text-center text-[11.5px] leading-relaxed text-muted">
          Every render is saved to your gallery automatically. Generation uses Gemini API quota and
          may incur charges depending on your Google AI plan.
        </p>
      </div>
    </form>
  );
}
