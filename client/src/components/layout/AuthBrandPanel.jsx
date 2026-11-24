import { Lock, Sparkles } from 'lucide-react';
import { Logo } from '../common/Logo.jsx';

export function AuthBrandPanel() {
  return (
    <section className="relative hidden flex-col gap-8 overflow-hidden border-r border-line p-8 lg:flex xl:p-14">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(700px 460px at 80% 10%, rgba(59,130,246,0.17), transparent 62%), radial-gradient(600px 500px at 10% 90%, rgba(99,102,241,0.14), transparent 62%)',
        }}
        aria-hidden="true"
      />

      <Logo />

      <div className="flex max-w-[520px] flex-col gap-4">
        <p className="eyebrow">AI thumbnail studio</p>
        <h1 className="text-[clamp(2rem,3.7vw,3.15rem)] leading-[1.02] tracking-[-0.035em]">
          Your next click magnet starts with one prompt.
        </h1>
        <p className="max-w-[46ch] text-[14.5px] leading-relaxed text-muted">
          ThumbForge turns a headline and a creative brief into a finished YouTube thumbnail, complete
          with composed-on-image type. Save every version, download the full-resolution file, iterate
          until it pops.
        </p>

        <ul className="mt-2 flex flex-col gap-3.5">
          <li className="flex items-start gap-3">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden="true" />
            <span>
              <strong className="block text-[13.5px] font-semibold">Gemini-rendered artwork</strong>
              <span className="text-[12.5px] leading-relaxed text-muted">
                Style, palette, aspect ratio and resolution under your control.
              </span>
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Lock className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden="true" />
            <span>
              <strong className="block text-[13.5px] font-semibold">A gallery only you can see</strong>
              <span className="text-[12.5px] leading-relaxed text-muted">
                Every render is scoped to your account and removable in one click.
              </span>
            </span>
          </li>
        </ul>
      </div>

      <div className="mt-auto flex w-full max-w-[460px] flex-col gap-2.5">
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/15 shadow-[0_40px_70px_-40px_rgba(37,99,235,0.55)]">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(120% 100% at 74% 86%, #2563eb 0%, rgba(59,130,246,0.35) 34%, transparent 66%), radial-gradient(90% 90% at 16% 10%, #22d3ee 0%, transparent 52%), linear-gradient(155deg, #0b1626, #050a12 74%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'repeating-linear-gradient(115deg, rgba(255,255,255,0.055) 0 1px, transparent 1px 22px)',
            }}
            aria-hidden="true"
          />
          <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
            16:9
          </span>
          <span className="absolute bottom-[12%] left-[8%] font-display text-[clamp(1.25rem,3vw,2.15rem)] font-bold leading-[0.95] tracking-[-0.03em] drop-shadow-[0_6px_26px_rgba(0,0,0,0.6)]">
            TOP 7 TOOLS
          </span>
        </div>
        <span className="text-[10.5px] uppercase tracking-[0.2em] text-muted">Forged with Gemini</span>
      </div>
    </section>
  );
}
