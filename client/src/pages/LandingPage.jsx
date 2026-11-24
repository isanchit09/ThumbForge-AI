import { Link } from 'react-router-dom';
import { ArrowRight, Check, Download, Layers, Palette, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { SiteHeader } from '../components/layout/SiteHeader.jsx';
import { SiteFooter } from '../components/layout/SiteFooter.jsx';
import { cn } from '../utils/cn.js';

const FEATURES = [
  {
    Icon: Wand2,
    title: 'Brief to finished artwork',
    body: 'Describe the scene, add your headline, and Gemini composes the subject, lighting and on-image type in one pass.',
  },
  {
    Icon: Layers,
    title: 'Every format you publish',
    body: 'Widescreen, square, vertical and classic 4:3 covers, rendered at 1K for speed or 2K and 4K for hero uploads.',
  },
  {
    Icon: Palette,
    title: 'Style and colour control',
    body: 'Pick a visual style and palette, or supply your own primary and accent hex colours so the render matches your brand.',
  },
  {
    Icon: ShieldCheck,
    title: 'A private gallery',
    body: 'Every render is saved to your account only. Reopen the brief, download the full-size file, or delete it in one click.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Write the hook',
    body: 'Type the exact title that will appear on the thumbnail, then describe the scene, subject and mood you want.',
  },
  {
    number: '02',
    title: 'Choose the look',
    body: 'Pick a niche, aspect ratio, style, palette and resolution. Custom colours are one click away if you need them.',
  },
  {
    number: '03',
    title: 'Forge and download',
    body: 'Generate, review the result in the studio, then download the file or find every version in your gallery.',
  },
];

const SAMPLES = [
  {
    src: '/showcase/ai-tools.jpg',
    alt: 'Futuristic AI processor artwork used as a thumbnail sample',
    title: 'I Tested 7 AI Tools',
    niche: 'Technology',
    palette: 'Neon Cyber',
  },
  {
    src: '/showcase/gaming.jpg',
    alt: 'Neon esports helmet artwork used as a thumbnail sample',
    title: 'This Headset Broke My Brain',
    niche: 'Gaming',
    palette: 'Neon Cyber',
  },
  {
    src: '/showcase/fitness.jpg',
    alt: 'Moody gym scene with blue rim lighting used as a thumbnail sample',
    title: '10 Minutes to a Stronger Core',
    niche: 'Fitness',
    palette: 'Neon Cyber',
  },
];

export function LandingPage() {
  const { isAuthenticated, status } = useAuth();

  const authed = status === 'ready' && isAuthenticated;
  const studioHref = authed ? '/studio' : '/signup';
  const studioLabel = authed ? 'Open studio' : 'Create Thumbnail';

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="outline-none">
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
            style={{
              backgroundImage:
                'radial-gradient(760px 460px at 78% -10%, rgba(59,130,246,0.22), transparent 64%), radial-gradient(620px 420px at 8% 18%, rgba(99,102,241,0.16), transparent 66%)',
            }}
            aria-hidden="true"
          />

          <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pb-20 lg:pt-24">
            <div className="flex flex-col items-start gap-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-ember/25 bg-ember/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Gemini-powered thumbnail studio
              </span>

              <h1 className="max-w-[16ch] text-[clamp(2.2rem,5.1vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
                Turn ideas into{' '}
                <span className="bg-gradient-to-br from-[#dbeafe] via-[#7cb2ff] to-ember bg-clip-text text-transparent">
                  scroll-stopping thumbnails.
                </span>
              </h1>

              <p className="max-w-[54ch] text-[15px] leading-relaxed text-muted sm:text-[16.5px]">
                Turn a headline and a creative brief into a finished YouTube thumbnail with composed
                on-image type. Choose the format, style and palette — ThumbForge handles the art
                direction, rendering and private gallery.
              </p>

              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                <Button as={Link} to={studioHref} size="lg" className="sm:px-6">
                  <Sparkles className="size-4" /> {studioLabel}
                </Button>
                {authed ? (
                  <Button as={Link} to="/gallery" variant="ghost" size="lg" className="sm:px-6">
                    My gallery <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <Button as={Link} to="/signup" variant="ghost" size="lg" className="sm:px-6">
                    Get Started <ArrowRight className="size-4" />
                  </Button>
                )}
              </div>

              <ul className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
                {['16:9, 1:1, 9:16 and 4:3', '1K, 2K and 4K renders', 'Private per-account gallery'].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <Check className="size-3.5 shrink-0 text-success" aria-hidden="true" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
              <div
                className="absolute -inset-6 -z-10 rounded-[38px] bg-gradient-to-br from-ember/25 via-transparent to-[#6366f1]/20 blur-2xl"
                aria-hidden="true"
              />
              <div className="surface overflow-hidden !rounded-[24px] p-2.5">
                <div className="relative overflow-hidden rounded-[16px] bg-black">
                  <img
                    src="/showcase/ai-tools.jpg"
                    alt="AI-generated thumbnail artwork showing a blue-lit processor on a circuit board"
                    className="aspect-video w-full object-cover"
                    width="1392"
                    height="752"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur">
                    16:9 · 1K
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <p className="font-display text-[clamp(1.3rem,3.4vw,2.15rem)] font-bold uppercase leading-[0.98] tracking-[-0.02em] drop-shadow-[0_6px_24px_rgba(0,0,0,0.7)]">
                      I Tested 7 AI Tools
                    </p>
                    <p className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/65">
                      Cinematic · Neon Cyber
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-4 -left-2 hidden items-center gap-2 rounded-xl border border-line-strong bg-[#070d18]/95 px-3 py-2 text-[12px] font-medium text-muted-2 shadow-[0_18px_40px_-18px_rgba(0,0,0,1)] backdrop-blur sm:flex">
                <Download className="size-3.5 text-ember" aria-hidden="true" />
                Full-resolution download included
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-[1180px] scroll-mt-20 px-4 py-14 sm:px-6 sm:py-18">
          <div className="mx-auto flex max-w-[640px] flex-col items-center gap-3 text-center">
            <p className="eyebrow">Everything in one studio</p>
            <h2 className="text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.06] tracking-[-0.03em]">
              From an idea to a publish-ready cover
            </h2>
            <p className="text-[14.5px] leading-relaxed text-muted">
              No design tools, no layered files. ThumbForge keeps the art direction, rendering and
              storage in one place so you can ship the next video faster.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ Icon, title, body }) => (
              <article
                key={title}
                className="surface flex flex-col gap-2.5 !rounded-[18px] p-5 transition hover:border-line-strong"
              >
                <span className="grid size-10 place-items-center rounded-[12px] border border-ember/25 bg-ember/10 text-ember">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-1 text-[15px] font-semibold">{title}</h3>
                <p className="text-[13px] leading-relaxed text-muted">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1180px] scroll-mt-20 px-4 py-14 sm:px-6 sm:py-18">
          <div className="surface overflow-hidden !rounded-[26px] p-6 sm:p-9">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
              <div className="flex flex-col gap-3">
                <p className="eyebrow">How it works</p>
                <h2 className="text-[clamp(1.7rem,3.2vw,2.4rem)] leading-[1.06] tracking-[-0.03em]">
                  Three steps, one strong thumbnail
                </h2>
                <p className="max-w-[38ch] text-[14px] leading-relaxed text-muted">
                  The studio turns your brief into a detailed art-direction prompt, validates every
                  option, and stores the finished render against your account.
                </p>
                <Button as={Link} to={studioHref} variant="ghost" className="mt-2 w-fit">
                  {studioLabel} <ArrowRight className="size-4" />
                </Button>
              </div>

              <ol className="grid gap-3 sm:grid-cols-3">
                {STEPS.map((step) => (
                  <li key={step.number} className="rounded-2xl border border-line bg-black/25 p-4">
                    <span className="font-display text-[11px] font-semibold tracking-[0.16em] text-ember-bright">
                      {step.number}
                    </span>
                    <h3 className="mt-2 text-[14.5px] font-semibold">{step.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="showcase" className="mx-auto max-w-[1180px] scroll-mt-20 px-4 py-14 sm:px-6 sm:py-18">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-3">
              <p className="eyebrow">Sample showcase</p>
              <h2 className="max-w-[26ch] text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.06] tracking-[-0.03em]">
                Rendered in the studio, ready for the feed
              </h2>
            </div>
            <p className="max-w-[36ch] text-[13px] leading-relaxed text-muted">
              Sample renders created for this showcase — every card is labelled. Swap the title,
              style and palette for your own channel.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLES.map((sample, index) => (
              <article
                key={sample.title}
                className={cn(
                  'surface group overflow-hidden !rounded-[18px] transition hover:-translate-y-0.5 hover:border-line-strong',
                  index === 0 && 'sm:col-span-2 lg:col-span-1',
                )}
              >
                <div className="relative aspect-video overflow-hidden bg-black">
                  <img
                    src={sample.src}
                    alt={sample.alt}
                    loading="lazy"
                    decoding="async"
                    width="1392"
                    height="752"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10.5px] font-semibold text-white/90 backdrop-blur">
                    16:9
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-full border border-ember/40 bg-[#0b1626]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#bfdbfe] backdrop-blur">
                    Sample
                  </span>
                  <p className="absolute inset-x-0 bottom-0 p-3.5 font-display text-[clamp(1rem,2.6vw,1.35rem)] font-bold uppercase leading-[1] tracking-[-0.02em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]">
                    {sample.title}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="chip-pill">{sample.niche}</span>
                  <span className="text-[11.5px] text-muted">{sample.palette}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Button as={Link} to={studioHref} size="lg" className="sm:px-6">
              <Sparkles className="size-4" /> {studioLabel}
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#38bdf8]/30 bg-[#38bdf8]/10 px-4 py-4 sm:flex-row sm:items-start sm:gap-3.5 sm:px-5">
            <span className="mt-0.5 hidden size-8 shrink-0 place-items-center rounded-lg bg-[#38bdf8]/15 text-[#7dd3fc] sm:grid">
              <Layers className="size-4" aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-[13.5px] text-[#bae6fd]">
                About image generation and API costs
              </strong>
              <p className="mt-1 max-w-[92ch] text-[12.5px] leading-relaxed text-[#93c5fd]">
                Every thumbnail is generated through the Gemini image API on the server that hosts
                this app. Image generation may consume Gemini API quota and may incur charges
                depending on your Google AI plan. Daily and per-window limits are enforced so a
                single account cannot exhaust the shared quota.
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
