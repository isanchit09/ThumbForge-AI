import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANTS = {
  primary:
    'bg-gradient-to-br from-ember-bright to-ember-deep text-[#ffffff] shadow-[0_14px_34px_-16px_rgba(37,99,235,0.95)] hover:-translate-y-px hover:shadow-[0_18px_38px_-14px_rgba(37,99,235,1)]',
  ghost: 'border border-line bg-white/5 text-white hover:border-line-strong hover:bg-white/10',
  danger: 'bg-danger text-white shadow-[0_12px_28px_-16px_rgba(229,72,77,0.9)] hover:bg-[#f05257]',
  dangerGhost:
    'border border-danger/30 bg-danger/10 text-[#ff9a9d] hover:border-danger/45 hover:bg-danger/20',
};

const SIZES = {
  sm: 'h-9 px-3 text-[13px]',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 rounded-xl px-5 text-[15px]',
};

export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  const isButton = Component === 'button';

  return (
    <Component
      {...(isButton ? { type, disabled: disabled || loading } : {})}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition-all duration-150 disabled:pointer-events-none disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </Component>
  );
}
