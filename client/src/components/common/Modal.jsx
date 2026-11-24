import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

// Open dialogs in mount order. Only the topmost one reacts to Escape and Tab so
// a confirmation opened over another dialog does not close both at once.
const dialogStack = [];

export function Modal({ open, onClose, children, className, labelledBy, showClose = true }) {
  const dialogRef = useRef(null);

  // Keep the latest handler without re-running the focus effect whenever a
  // parent re-renders with a new inline onClose function.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement;
    const focusableSelector =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusables = () => Array.from(dialog?.querySelectorAll(focusableSelector) ?? []);

    dialogStack.push(dialog);
    (focusables()[0] ?? dialog)?.focus?.();

    const onKey = (event) => {
      if (dialogStack[dialogStack.length - 1] !== dialog) return;

      if (event.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab') return;

      // Trap focus inside the dialog.
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);

    return () => {
      const index = dialogStack.indexOf(dialog);
      if (index !== -1) dialogStack.splice(index, 1);

      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/70 p-3 backdrop-blur-md sm:p-6"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cn('animate-rise relative w-full outline-none', className)}
      >
        {showClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="icon-btn absolute right-3 top-3 z-10 !bg-black/50 !text-white/80 hover:!bg-black/70"
          >
            <X className="size-4" />
          </button>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onCancel}
      showClose={false}
      labelledBy="confirm-title"
      className="max-w-[440px]"
    >
      <div className="surface flex flex-col gap-3 p-6">
        <h2 id="confirm-title" className="text-xl">
          {title}
        </h2>
        {description ? <p className="text-[13.5px] leading-relaxed text-muted">{description}</p> : null}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
