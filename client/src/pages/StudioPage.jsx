import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, FlaskConical } from 'lucide-react';
import { useStudio } from '../hooks/useStudio.js';
import { useHealth } from '../hooks/useHealth.js';
import { GeneratorForm } from '../components/thumbnails/GeneratorForm.jsx';
import { PreviewStage } from '../components/thumbnails/PreviewStage.jsx';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';

export function StudioPage() {
  const studio = useStudio();
  const health = useHealth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const demoModes = [];
  if (health?.ai === 'mock') demoModes.push('placeholder images');
  if (health?.storage?.driver === 'local') demoModes.push('local disk storage');

  async function handleDelete() {
    setDeleting(true);
    try {
      await studio.clearResult();
      setConfirmOpen(false);
    } catch {
      // clearResult already surfaced the error via toast.
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-rise mx-auto flex max-w-[1320px] flex-col gap-6 sm:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2.5">
          <p className="eyebrow">Thumbnail studio</p>
          <h1 className="max-w-[24ch] text-[clamp(1.75rem,3.1vw,2.65rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Forge a thumbnail that{' '}
            <span className="bg-gradient-to-br from-[#bfdbfe] via-ember to-ember-deep bg-clip-text text-transparent">
              earns the click.
            </span>
          </h1>
          <p className="max-w-[62ch] text-[14.5px] text-muted sm:text-[15.5px]">
            Write the headline, describe the scene, choose a look. Gemini renders a finished,
            text-integrated thumbnail and saves every version to your gallery.
          </p>
        </div>
        <Button as={Link} to="/gallery" variant="ghost" className="max-sm:w-full">
          Open gallery <ArrowRight className="size-4" />
        </Button>
      </header>

      {demoModes.length > 0 ? (
        <div
          className="flex items-start gap-3 rounded-2xl border border-[#38bdf8]/30 bg-[#38bdf8]/10 px-4 py-3.5 text-[#bae6fd]"
          role="status"
        >
          {health?.ai === 'mock' ? (
            <FlaskConical className="mt-0.5 size-4 shrink-0 text-[#7dd3fc]" />
          ) : (
            <Database className="mt-0.5 size-4 shrink-0 text-[#7dd3fc]" />
          )}
          <div>
            <strong className="block text-[13.5px]">Development mode: {demoModes.join(' + ')}.</strong>
            <p className="mt-0.5 text-[13px] text-[#93c5fd]">
              Set <code className="rounded bg-white/10 px-1 py-0.5">GEMINI_API_KEY</code> with{' '}
              <code className="rounded bg-white/10 px-1 py-0.5">GEMINI_MOCK_IMAGES=false</code>, and add your
              Cloudinary credentials with{' '}
              <code className="rounded bg-white/10 px-1 py-0.5">STORAGE_DRIVER=cloudinary</code>, to go live.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid items-start gap-5 sm:gap-6 xl:grid-cols-[minmax(0,470px)_minmax(0,1fr)]">
        <GeneratorForm studio={studio} supportedSizes={health?.imageSizes} />
        <PreviewStage studio={studio} onDelete={() => setConfirmOpen(true)} />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        busy={deleting}
        title="Delete this thumbnail?"
        description="The image is removed from storage and your gallery. This cannot be undone."
        confirmLabel="Delete thumbnail"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
