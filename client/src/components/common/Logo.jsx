import { Zap } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export function Logo({ showWord = true, className }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight', className)}>
      <span className="grid size-9 place-items-center rounded-[11px] bg-gradient-to-br from-ember-bright to-ember-deep text-[#ffffff] shadow-[0_8px_24px_-10px_rgba(37,99,235,0.9)]">
        <Zap className="size-[18px] fill-current" strokeWidth={2.2} aria-hidden="true" />
      </span>
      {showWord ? (
        <span>
          Thumb<span className="text-muted-2">Forge</span>
          <em className="ml-1.5 rounded-md border border-ember/30 bg-ember/10 px-1.5 py-0.5 align-middle text-[10px] not-italic tracking-[0.14em] text-[#93c5fd]">
            AI
          </em>
        </span>
      ) : null}
    </span>
  );
}
