import { Link } from 'react-router-dom';
import { Images, Sparkles } from 'lucide-react';
import { Button } from '../common/Button.jsx';

export function GallerySkeleton() {
  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="surface overflow-hidden !rounded-[18px]">
          <div className="skeleton aspect-video w-full" />
          <div className="flex flex-col gap-2 px-4 py-4">
            <div className="skeleton h-3 w-4/5 rounded-md" />
            <div className="skeleton h-3 w-2/5 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyGallery() {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-[18px] border border-ember/25 bg-ember/10 text-ember">
        <Images className="size-6" aria-hidden="true" />
      </span>
      <h2 className="text-xl">Your gallery is empty</h2>
      <p className="max-w-[42ch] text-[13.5px] text-muted">
        Generate your first thumbnail and it will appear here, ready to download or delete.
      </p>
      <Button as={Link} to="/studio" className="mt-1.5">
        <Sparkles className="size-4" /> Open the studio
      </Button>
    </div>
  );
}

export function GalleryError({ message, onRetry }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-16 text-center">
      <Images className="size-8 text-muted" aria-hidden="true" />
      <h2 className="text-xl">We couldn&apos;t load your gallery</h2>
      <p className="max-w-[42ch] text-[13.5px] text-muted">{message}</p>
      <Button variant="ghost" onClick={onRetry} className="mt-1.5">
        Try again
      </Button>
    </div>
  );
}
