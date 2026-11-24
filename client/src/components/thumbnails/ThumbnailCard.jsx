import { Download, Trash2 } from 'lucide-react';
import { formatBytes, relativeTime } from '../../utils/format.js';

export function ThumbnailCard({ thumbnail, onOpen, onDelete }) {
  return (
    <article className="surface group overflow-hidden !rounded-[18px] transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_26px_46px_-30px_rgba(0,0,0,1)]">
      <button
        type="button"
        onClick={() => onOpen(thumbnail)}
        aria-label={`View ${thumbnail.title}`}
        className="relative block aspect-video w-full cursor-zoom-in overflow-hidden bg-[#050810] p-0"
      >
        <img
          src={thumbnail.imageUrl}
          alt={`Thumbnail: ${thumbnail.title}`}
          loading="lazy"
          decoding="async"
          className="size-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10.5px] font-semibold text-white/90 backdrop-blur">
          {thumbnail.aspectRatio}
        </span>
        <span className="absolute inset-0 grid place-items-center bg-black/40 text-[12px] font-semibold uppercase tracking-[0.08em] text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          View
        </span>
      </button>

      <div className="flex flex-col gap-2 px-4 py-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{thumbnail.title}</h3>
        <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <span>{relativeTime(thumbnail.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{thumbnail.imageSize}</span>
          <span aria-hidden="true">·</span>
          <span>{formatBytes(thumbnail.byteSize)}</span>
        </p>
        <div className="flex justify-end gap-1.5">
          <a
            href={thumbnail.downloadUrl}
            className="icon-btn size-8"
            title="Download image"
            aria-label={`Download ${thumbnail.title}`}
          >
            <Download className="size-4" />
          </a>
          <button
            type="button"
            onClick={() => onDelete(thumbnail)}
            className="icon-btn size-8 hover:!border-danger/40 hover:!bg-danger/10 hover:!text-[#ff9a9d]"
            title="Delete thumbnail"
            aria-label={`Delete ${thumbnail.title}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
