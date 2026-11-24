import { cn } from '../../utils/cn.js';

export function Field({ label, htmlFor, hint, error, right, children, className }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[12.5px] font-semibold text-muted-2">
          {label}
        </label>
        {right}
      </div>
      {children}
      {error ? (
        <p className="text-xs text-[#ff9a9d]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid, ...props }) {
  return (
    <input
      className={cn(
        'input-base',
        invalid && 'border-danger/70 focus:border-danger focus:ring-danger/15',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Textarea({ className, invalid, ...props }) {
  return (
    <textarea
      className={cn(
        'input-base min-h-[110px] resize-y leading-relaxed',
        invalid && 'border-danger/70 focus:border-danger focus:ring-danger/15',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}
