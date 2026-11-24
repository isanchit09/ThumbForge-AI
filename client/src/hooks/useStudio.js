import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_SELECTION, LIMITS } from '@shared/catalog.js';
import { studioService } from '../services/studioService.js';

const IDEAS = [
  {
    title: 'I Tested 7 AI Tools',
    prompt:
      'A determined creator at a glowing workstation, surrounded by floating holographic interfaces and drifting blue sparks',
  },
  {
    title: 'The Truth About Passive Income',
    prompt: 'A sleek glass vault overflowing with golden coins, one coin spotlit in mid-air above the pile',
  },
  {
    title: '30 Days Alone in the Mountains',
    prompt: 'A lone hiker on a knife-edge ridge at sunrise, dramatic clouds parting, alpine lake far below',
  },
  {
    title: 'This Camera Changed Everything',
    prompt: 'A vintage camera splitting open with beams of light, film strips curling through the air around it',
  },
  {
    title: 'Why Your Code Is Slow',
    prompt: 'A towering stack of glowing server racks with one overheating red node, smoke curling upward',
  },
];

export const PRESETS = [
  {
    id: 'youtube',
    name: 'YouTube Classic',
    hint: '16:9 · cinematic · ember',
    selection: { aspectRatio: '16:9', palette: 'ember', style: 'cinematic' },
  },
  {
    id: 'shorts',
    name: 'Shorts Hook',
    hint: '9:16 · bold graphic · cyber',
    selection: { aspectRatio: '9:16', palette: 'cyber', style: 'bold-graphic' },
  },
  {
    id: 'product',
    name: 'Clean Product',
    hint: '1:1 · minimal · mono',
    selection: { aspectRatio: '1:1', palette: 'mono', style: 'minimal' },
  },
];

const NO_FIELD_ERRORS = { title: '', prompt: '' };

/** Mirrors the server's Zod schema so the user sees problems before a request. */
export function validateFields({ title, prompt }) {
  const errors = { ...NO_FIELD_ERRORS };
  const trimmedTitle = title.trim();
  const trimmedPrompt = prompt.trim();

  if (!trimmedTitle) {
    errors.title = 'A title is required — it becomes the headline in the artwork.';
  } else if (trimmedTitle.length < LIMITS.titleMin) {
    errors.title = `Use at least ${LIMITS.titleMin} characters.`;
  } else if (trimmedTitle.length > LIMITS.titleMax) {
    errors.title = `Keep the title under ${LIMITS.titleMax} characters.`;
  }

  if (trimmedPrompt.length < LIMITS.promptMin) {
    errors.prompt = `Describe the scene in at least ${LIMITS.promptMin} characters.`;
  } else if (trimmedPrompt.length > LIMITS.promptMax) {
    errors.prompt = `Keep the description under ${LIMITS.promptMax} characters.`;
  }

  return errors;
}

const hasErrors = (errors) => Boolean(errors.title || errors.prompt);

export function useStudio() {
  const [selection, setSelection] = useState(DEFAULT_SELECTION);
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [niche, setNiche] = useState('');
  const [useCustomColors, setUseCustomColors] = useState(false);
  const [customColors, setCustomColors] = useState({ primary: '#3B82F6', accent: '#22D3EE' });
  const [fieldErrors, setFieldErrors] = useState(NO_FIELD_ERRORS);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    if (!busy) return undefined;

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);

    return () => window.clearInterval(timer);
  }, [busy]);

  const setOption = useCallback((key, value) => {
    setSelection((current) => ({ ...current, [key]: value }));
  }, []);

  const updateTitle = useCallback((value) => {
    setTitle(value);
    setFieldErrors((current) => (current.title ? { ...current, title: '' } : current));
  }, []);

  const updatePrompt = useCallback((value) => {
    setPrompt(value);
    setFieldErrors((current) => (current.prompt ? { ...current, prompt: '' } : current));
  }, []);

  const validateField = useCallback((key) => {
    const errors = validateFields({ title, prompt });
    setFieldErrors((current) => ({ ...current, [key]: errors[key] }));
  }, [title, prompt]);

  const applyPreset = useCallback((preset) => {
    setSelection((current) => ({ ...current, ...preset.selection }));
    setError('');
  }, []);

  const surpriseMe = useCallback(() => {
    const options = IDEAS.filter((idea) => idea.title !== title);
    const idea = options[Math.floor(Math.random() * options.length)] ?? IDEAS[0];
    setTitle(idea.title);
    setPrompt(idea.prompt);
    setFieldErrors(NO_FIELD_ERRORS);
    setError('');
  }, [title]);

  const generate = useCallback(async () => {
    if (busy) return;

    const errors = validateFields({ title, prompt });
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      setError('');
      return;
    }

    setError('');
    setBusy(true);
    setElapsed(0);

    try {
      const data = await studioService.generate({
        title: title.trim(),
        prompt: prompt.trim(),
        niche: niche || undefined,
        customColors: useCustomColors ? customColors : undefined,
        ...selection,
      });
      setResult(data.thumbnail);
      setMeta(data.meta);
      toast.success('Thumbnail forged and saved to your gallery.');
    } catch (requestError) {
      // Keep the previous render on screen so a failed retry never destroys it.
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setBusy(false);
    }
  }, [busy, title, prompt, niche, useCustomColors, customColors, selection]);

  const clearResult = useCallback(async () => {
    if (!result) return;

    try {
      await studioService.remove(result.id);
      setResult(null);
      setMeta(null);
      toast.success('Thumbnail deleted.');
    } catch (requestError) {
      toast.error(requestError.message);
      throw requestError;
    }
  }, [result]);

  const activePreset = useMemo(
    () =>
      PRESETS.find((preset) =>
        Object.entries(preset.selection).every(([key, value]) => selection[key] === value),
      )?.id ?? '',
    [selection],
  );

  // True when the form no longer matches the settings that produced the render.
  const resultDirty = useMemo(() => {
    if (!result) return false;
    const saved = result.colors ?? {};
    const savedPrimary = (saved.primary || '').toLowerCase();
    const savedAccent = (saved.accent || '').toLowerCase();

    return (
      title.trim() !== result.title ||
      prompt.trim() !== result.prompt ||
      niche !== (result.category || '') ||
      selection.aspectRatio !== result.aspectRatio ||
      selection.style !== result.style ||
      selection.palette !== saved.palette ||
      selection.resolution !== result.imageSize ||
      (useCustomColors
        ? customColors.primary.toLowerCase() !== savedPrimary ||
          customColors.accent.toLowerCase() !== savedAccent
        : Boolean(savedPrimary || savedAccent))
    );
  }, [result, title, prompt, niche, selection, useCustomColors, customColors]);

  return {
    title,
    setTitle: updateTitle,
    prompt,
    setPrompt: updatePrompt,
    niche,
    setNiche,
    useCustomColors,
    setUseCustomColors,
    customColors,
    setCustomColors,
    selection,
    setOption,
    applyPreset,
    activePreset,
    surpriseMe,
    fieldErrors,
    validateField,
    busy,
    elapsed,
    error,
    result,
    resultDirty,
    meta,
    generate,
    clearResult,
  };
}
