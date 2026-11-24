import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useGallery } from '../hooks/useGallery.js';
import { ThumbnailCard } from '../components/thumbnails/ThumbnailCard.jsx';
import { ThumbnailLightbox } from '../components/thumbnails/ThumbnailLightbox.jsx';
import { EmptyGallery, GalleryError, GallerySkeleton } from '../components/thumbnails/GalleryStates.jsx';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';

export function GalleryPage() {
  const {
    items,
    total,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMoreError,
    refresh,
    loadMore,
    remove,
  } = useGallery();
  const [active, setActive] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!pendingDelete) return;
    const id = pendingDelete.id;

    setDeleting(true);
    try {
      await remove(id);
      setActive((current) => (current?.id === id ? null : current));
      setPendingDelete(null);
      toast.success('Thumbnail deleted.');
    } catch (requestError) {
      // The server refuses deletes for thumbnails the caller does not own
      // (404), so surface its message rather than removing the card locally.
      toast.error(requestError.message);
    } finally {
      setDeleting(false);
    }
  }

  const hasItems = !error && !loading && items.length > 0;

  return (
    <div className="animate-rise mx-auto flex max-w-[1320px] flex-col gap-6 sm:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2.5">
          <p className="eyebrow">Your gallery</p>
          <h1 className="max-w-[24ch] text-[clamp(1.75rem,3.1vw,2.65rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Every render,{' '}
            <span className="bg-gradient-to-br from-[#bfdbfe] via-ember to-ember-deep bg-clip-text text-transparent">
              ready to ship.
            </span>
          </h1>
          <p className="max-w-[62ch] text-[14.5px] text-muted sm:text-[15.5px]">
            {total > 0
              ? `${total} thumbnail${total === 1 ? '' : 's'} saved to your account. Open any render to inspect the brief or download the full-resolution file.`
              : 'Renders you generate land here automatically, with the full-resolution file ready to download.'}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button variant="ghost" onClick={refresh} loading={loading} aria-label="Refresh gallery">
            <RefreshCw className="size-4" /> Refresh
          </Button>
          <Button as={Link} to="/studio" className="flex-1 sm:flex-none">
            <Sparkles className="size-4" /> New thumbnail
          </Button>
        </div>
      </header>

      {error ? <GalleryError message={error} onRetry={refresh} /> : null}
      {!error && loading ? <GallerySkeleton /> : null}
      {!error && !loading && items.length === 0 ? <EmptyGallery /> : null}

      {hasItems ? (
        <>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
            {items.map((thumbnail) => (
              <ThumbnailCard
                key={thumbnail.id}
                thumbnail={thumbnail}
                onOpen={setActive}
                onDelete={setPendingDelete}
              />
            ))}
          </div>

          <div className="flex flex-col items-center gap-2">
            {hasMore ? (
              <Button variant="ghost" onClick={loadMore} loading={loadingMore}>
                {loadingMore ? 'Loading more…' : 'Load more'}
              </Button>
            ) : null}

            <p className="text-[11.5px] tabular-nums text-muted" aria-live="polite">
              Showing {items.length} of {total} thumbnail{total === 1 ? '' : 's'}
            </p>

            {loadMoreError ? (
              <p className="flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#ff9a9d]" role="alert">
                {loadMoreError}
                <button
                  type="button"
                  onClick={loadMore}
                  className="font-semibold text-ember-bright underline underline-offset-2 hover:text-[#93c5fd]"
                >
                  Retry
                </button>
              </p>
            ) : null}
          </div>
        </>
      ) : null}

      <ThumbnailLightbox thumbnail={active} onClose={() => setActive(null)} onDelete={setPendingDelete} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        busy={deleting}
        title="Delete this thumbnail?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from storage and your gallery. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete thumbnail"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
