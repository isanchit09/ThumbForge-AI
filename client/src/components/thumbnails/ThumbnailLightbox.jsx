import { Download, Trash2 } from 'lucide-react';
import { findAspectRatio, findPalette, findStyle } from '@shared/catalog.js';
import { Modal } from '../common/Modal.jsx';
import { Button } from '../common/Button.jsx';
import { Chip } from '../common/Chip.jsx';
import { formatBytes, formatDate } from '../../utils/format.js';

export function ThumbnailLightbox({ thumbnail, onClose, onDelete }) {
  const ratio = thumbnail ? findAspectRatio(thumbnail.aspectRatio) : null;
  const palette = thumbnail ? findPalette(thumbnail.colors?.palette) : null;
  const style = thumbnail ? findStyle(thumbnail.style) : null;

  return (
    <Modal
      open={Boolean(thumbnail)}
      onClose={onClose}
      labelledBy="lightbox-title"
      className="max-w-[1140px]"
    >
      {thumbnail ? (
        <div className="grid max-h-[92vh] overflow-y-auto rounded-[22px] border border-line-strong bg-[#070d18] shadow-[0_50px_100px_-40px_rgba(0,0,0,1)] lg:max-h-[88vh] lg:grid-cols-[minmax(0,1fr)_348px] lg:overflow-hidden">
          <div className="grid min-h-0 place-items-center bg-[#04070d] p-4 sm:p-6">
            <img
              src={thumbnail.imageUrl}
              alt={`Thumbnail: ${thumbnail.title}`}
              className="max-h-[52vh] w-auto max-w-full rounded-xl object-contain shadow-[0_30px_60px_-30px_rgba(0,0,0,1)] lg:max-h-[calc(88vh-52px)]"
            />
          </div>

          <aside className="flex flex-col gap-4 border-t border-line bg-gradient-to-b from-panel to-[#070d18] p-5 sm:p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <p className="eyebrow">Thumbnail details</p>
            <h2 id="lightbox-title" className="pr-10 text-[21px] leading-tight">
              {thumbnail.title}
            </h2>

            <div className="flex flex-wrap gap-1.5">
              <Chip>
                {thumbnail.aspectRatio} · {ratio?.name}
              </Chip>
              <Chip>{thumbnail.imageSize}</Chip>
              <Chip>{style?.name}</Chip>
              {thumbnail.category ? <Chip>{thumbnail.category}</Chip> : null}
              <Chip swatch={palette?.colors?.[0]}>{palette?.name}</Chip>
              {thumbnail.colors?.primary ? (
                <Chip swatch={thumbnail.colors.primary}>
                  {thumbnail.colors.primary} / {thumbnail.colors.accent}
                </Chip>
              ) : null}
            </div>

            <div>
              <h3 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                Creative direction
              </h3>
              <p className="text-[13px] leading-relaxed text-muted-2">{thumbnail.prompt}</p>
            </div>

            <dl className="grid grid-cols-3 gap-2.5 border-y border-line py-3.5 max-sm:grid-cols-2">
              <div>
                <dt className="mb-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">Created</dt>
                <dd className="text-xs font-medium">{formatDate(thumbnail.createdAt)}</dd>
              </div>
              <div>
                <dt className="mb-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">File size</dt>
                <dd className="text-xs font-medium">{formatBytes(thumbnail.byteSize)}</dd>
              </div>
              <div>
                <dt className="mb-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">Model</dt>
                <dd className="break-words text-xs font-medium">{thumbnail.model}</dd>
              </div>
            </dl>

            <div className="mt-auto flex flex-wrap gap-2">
              <Button as="a" href={thumbnail.downloadUrl}>
                <Download className="size-4" /> Download
              </Button>
              <Button variant="dangerGhost" onClick={() => onDelete(thumbnail)}>
                <Trash2 className="size-4" /> Delete
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </Modal>
  );
}
