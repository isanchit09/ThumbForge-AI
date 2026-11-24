import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Download,
  Images,
  RefreshCw,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { accountService } from '../services/accountService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { formatDate, initials, relativeTime } from '../utils/format.js';

function ProgressStat({ label, value, max, hint }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="rounded-xl border border-line bg-black/25 p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-muted">{label}</span>
        <span className="text-[12.5px] font-semibold tabular-nums text-muted-2">
          {value} / {max}
        </span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} of ${max}`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-ember-bright to-ember transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-muted">{hint}</p>
    </div>
  );
}

function RecentCard({ thumbnail }) {
  return (
    <article className="overflow-hidden rounded-xl border border-line bg-black/25 transition hover:border-line-strong">
      <Link
        to="/gallery"
        aria-label={`Open ${thumbnail.title} in your gallery`}
        className="block bg-[#050810]"
      >
        <img
          src={thumbnail.imageUrl}
          alt={`Thumbnail: ${thumbnail.title}`}
          loading="lazy"
          decoding="async"
          className="aspect-video w-full object-contain"
        />
      </Link>
      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <h3 className="truncate text-[12.5px] font-semibold" title={thumbnail.title}>
            {thumbnail.title}
          </h3>
          <p className="mt-0.5 text-[11px] text-muted">
            {thumbnail.aspectRatio} · {relativeTime(thumbnail.createdAt)}
          </p>
        </div>
        <a
          href={thumbnail.downloadUrl}
          className="icon-btn size-8 shrink-0"
          title="Download image"
          aria-label={`Download ${thumbnail.title}`}
        >
          <Download className="size-4" />
        </a>
      </div>
    </article>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]" aria-hidden="true">
      <div className="surface flex flex-col gap-4 p-5 sm:p-6">
        <div className="skeleton h-4 w-40 rounded-md" />
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border border-line">
              <div className="skeleton aspect-video w-full" />
              <div className="flex flex-col gap-2 p-3">
                <div className="skeleton h-3 w-3/4 rounded-md" />
                <div className="skeleton h-2.5 w-1/2 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="surface flex flex-col gap-4 p-5 sm:p-6">
        <div className="skeleton size-14 rounded-2xl" />
        <div className="skeleton h-4 w-2/3 rounded-md" />
        <div className="skeleton h-3 w-1/2 rounded-md" />
        <div className="skeleton h-16 w-full rounded-xl" />
        <div className="skeleton h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAccount(await accountService.overview());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const profile = account?.user ?? user;
  const firstName = profile?.name?.trim().split(/\s+/)[0] ?? 'creator';
  const recent = account?.recent ?? [];

  return (
    <div className="animate-rise mx-auto flex max-w-[1180px] flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <p className="eyebrow">Dashboard</p>
          <h1 className="text-[clamp(1.75rem,3.1vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Welcome back, <span className="text-white">{firstName}</span>.
          </h1>
          <p className="max-w-[60ch] text-[14.5px] text-muted sm:text-[15.5px]">
            {account && account.totalThumbnails > 0
              ? `You have ${account.totalThumbnails} saved thumbnail${account.totalThumbnails === 1 ? '' : 's'}. Pick up a new idea or revisit your latest render.`
              : 'Your studio is ready. Describe a hook and Gemini will build the first thumbnail for your gallery.'}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button variant="ghost" onClick={load} loading={loading} aria-label="Refresh dashboard">
            <RefreshCw className="size-4" /> Refresh
          </Button>
          <Button as={Link} to="/studio" className="flex-1 sm:flex-none">
            <Sparkles className="size-4" /> Create thumbnail
          </Button>
        </div>
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {loading ? 'Loading your dashboard.' : error ? 'Your dashboard could not be loaded.' : 'Dashboard ready.'}
      </p>

      {error ? (
        <div className="surface flex flex-col items-center gap-3 px-6 py-14 text-center">
          <TriangleAlert className="size-8 text-[#ff9a9d]" aria-hidden="true" />
          <h2 className="text-xl">We couldn&apos;t load your dashboard</h2>
          <p className="max-w-[42ch] text-[13.5px] text-muted">{error}</p>
          <Button variant="ghost" onClick={load} className="mt-1">
            Try again
          </Button>
        </div>
      ) : null}

      {!error && loading ? <DashboardSkeleton /> : null}

      {!error && !loading && account ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            <section className="surface flex flex-col gap-4 p-5 sm:p-6" aria-labelledby="recent-heading">
              <div className="flex items-center justify-between gap-3">
                <h2 id="recent-heading" className="flex items-center gap-2 text-[15px] font-semibold">
                  <Images className="size-4 text-ember" aria-hidden="true" />
                  Recent creations
                </h2>
                {recent.length > 0 ? (
                  <Link
                    to="/gallery"
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ember-bright transition hover:text-[#93c5fd]"
                  >
                    View all <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>

              {recent.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {recent.map((thumbnail) => (
                    <RecentCard key={thumbnail.id} thumbnail={thumbnail} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-5 py-10 text-center">
                  <span className="grid size-11 place-items-center rounded-xl border border-ember/25 bg-ember/10 text-ember">
                    <Sparkles className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold">No renders yet</h3>
                    <p className="mt-1 max-w-[40ch] text-[12.5px] leading-relaxed text-muted">
                      Your first thumbnail will appear here as soon as it is generated.
                    </p>
                  </div>
                  <Button as={Link} to="/studio" size="sm">
                    <Sparkles className="size-4" /> Create your first thumbnail
                  </Button>
                </div>
              )}
            </section>

            <section className="surface flex flex-col gap-3 p-5 sm:p-6" aria-labelledby="shortcuts-heading">
              <h2 id="shortcuts-heading" className="text-[15px] font-semibold">
                Quick actions
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <Link
                  to="/studio"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-[13.5px] font-medium transition hover:border-line-strong hover:bg-white/[0.05]"
                >
                  Start a new thumbnail
                  <ArrowRight className="size-4 text-ember" aria-hidden="true" />
                </Link>
                <Link
                  to="/gallery"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-[13.5px] font-medium transition hover:border-line-strong hover:bg-white/[0.05]"
                >
                  Browse every render
                  <ArrowRight className="size-4 text-ember" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>

          <section className="surface flex flex-col gap-5 p-5 sm:p-6" aria-labelledby="account-heading">
            <h2 id="account-heading" className="text-[15px] font-semibold">
              Account summary
            </h2>

            <div className="flex items-center gap-3.5">
              <span
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] font-display text-lg font-bold text-white"
                aria-hidden="true"
              >
                {initials(profile?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold">{profile?.name}</p>
                <p className="truncate text-[12.5px] text-muted">{profile?.email}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <ProgressStat
                label="Renders today"
                value={account.generatedToday}
                max={account.dailyLimit}
                hint="Allowance resets at midnight UTC."
              />
              <ProgressStat
                label="Saved thumbnails"
                value={account.totalThumbnails}
                max={account.galleryLimit}
                hint="Delete old renders to free gallery slots."
              />
            </div>

            <dl className="flex flex-col gap-2.5 border-t border-line pt-4 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <CalendarDays className="size-3.5" aria-hidden="true" /> Member since
                </dt>
                <dd className="font-medium">{formatDate(profile?.createdAt) || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Session</dt>
                <dd className="font-medium text-success">Signed in securely</dd>
              </div>
            </dl>

            <p className="text-[11.5px] leading-relaxed text-muted">
              Generation uses Gemini API quota and may incur charges depending on your Google AI plan.
            </p>
          </section>
        </div>
      ) : null}
    </div>
  );
}
