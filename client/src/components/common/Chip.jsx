import { cn } from '../../utils/cn.js';

export function Chip({ children, className, swatch }) {
  return (
    <span className={cn('chip-pill', className)}>
      {swatch ? (
        <span className="size-2 rounded-full" style={{ background: swatch }} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
