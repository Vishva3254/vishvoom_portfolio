import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import LoginForm from '@/components/stats/LoginForm';
import OwnVisits from '@/components/stats/OwnVisits';
import { hasDatabase } from '@/lib/server/db';
import { hasPassword, isSignedIn } from '@/lib/server/session';
import { loadStats, type Count, type VisitRow } from '@/lib/server/visits';
import { logout } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Visit statistics', robots: { index: false, follow: false } };

const RANGES = [7, 30, 180];

const countryNames = new Intl.DisplayNames('en', { type: 'region' });
function countryName(code: string) {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

const duration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
};
const dayName = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#0a1018] text-slate-300">
      <main className="mx-auto max-w-5xl px-5 py-10 leading-relaxed">
        <h1 className="text-3xl font-bold tracking-tight text-white">Visit statistics</h1>
        {children}
      </main>
    </div>
  );
}

function DayChart({ days }: { days: Count[] }) {
  const most = Math.max(...days.map((day) => day.count));
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold text-white">Visits per day</h2>
      <p className="text-sm text-slate-400">Busiest day: {most}</p>
      <div className={`mt-10 flex h-40 items-stretch border-b border-slate-600 ${days.length > 60 ? '' : 'gap-0.5'}`}>
        {days.map((day) => (
          <div
            key={day.label}
            role="img"
            aria-label={`${dayName(day.label)}: ${day.count}`}
            className="group relative flex min-w-0 flex-1 items-end justify-center hover:bg-slate-800"
          >
            <div className="w-full max-w-6 rounded-t-[4px] bg-cyan-500" style={{ height: `${(day.count / Math.max(most, 1)) * 100}%` }} />
            <div className="pointer-events-none absolute -top-9 z-10 hidden whitespace-nowrap rounded bg-slate-100 px-2 py-1 text-xs text-slate-900 group-first:left-0 group-last:right-0 group-hover:block">
              <strong>{day.count}</strong> on {dayName(day.label)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-400">
        <span>{dayName(days[0].label)}</span>
        <span>Today</span>
      </div>
    </section>
  );
}

function BarList({ title, note, rows, format = String }: {
  title: string,
  note?: string,
  rows: Count[],
  format?: (count: number) => string
}) {
  const most = Math.max(...rows.map((row) => row.count), 1);
  return (
    <section>
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {note && <p className="text-sm text-slate-400">{note}</p>}
      {rows.length === 0 ? <p className="mt-3 text-slate-400">Nothing yet.</p> : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex justify-between gap-4 text-sm">
                <span className="min-w-0 break-words">{row.label}</span>
                <span className="shrink-0 tabular-nums text-white">{format(row.count)}</span>
              </div>
              <div aria-hidden className="mt-1 h-1.5 rounded-r-[4px] bg-cyan-500" style={{ width: `${Math.max((row.count / most) * 100, 1)}%` }} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function describe({ name, data }: VisitRow['events'][number]) {
  switch (name) {
    case 'page': return `Opened ${data.path === '/' ? 'the 3D site' : data.path}`;
    case 'start-3d': return 'Started the 3D world';
    case 'planet': return `Entered ${data.planet}`;
    case 'tab': return `Opened the tab ${data.tab} in ${data.planet}`;
    case 'time-spent': return `Spent ${duration(Number(data.seconds))} in: ${data.place}`;
    case 'section-read': return `Read the section ${data.section}`;
    case 'cv': return `${data.action === 'download' ? 'Downloaded' : 'Opened'} the ${data.language} CV`;
    case 'contact': return `Clicked on ${data.by}`;
    case 'link': return `Went to ${data.to}`;
    case 'chat-opened': return 'Opened the chatbot';
    case 'chat-question': return 'Asked the chatbot a question';
    default: return name;
  }
}

function Visit({ visit }: { visit: VisitRow }) {
  const place = [visit.city, visit.country && countryName(visit.country)].filter(Boolean).join(', ') || 'Unknown place';
  return (
    <details className="border-b border-slate-700 py-3">
      <summary className="cursor-pointer">
        <span className="text-white">{visit.started}</span>, {place}, {visit.device}, {visit.browser}, {duration(visit.seconds)}
        <span className="text-slate-400">, from {visit.source ?? visit.referrer ?? 'a direct link'}</span>
      </summary>
      <ol className="mt-3 space-y-1 pl-5 text-sm">
        {visit.events.map((event, i) => (
          <li key={i}>
            <span className="mr-3 tabular-nums text-slate-400">{event.time}</span>
            {describe(event)}
          </li>
        ))}
      </ol>
    </details>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  if (!hasDatabase || !hasPassword) {
    return <Frame><p className="mt-4">This page is not set up yet.</p></Frame>;
  }
  if (!(await isSignedIn())) return <Frame><LoginForm /></Frame>;

  const asked = Number((await searchParams).days);
  const days = RANGES.includes(asked) ? asked : 30;
  const stats = await loadStats(days).catch((error: unknown) => {
    console.error('Loading statistics failed:', error instanceof Error ? error.message : error);
    return null;
  });
  if (!stats) {
    return <Frame><p role="alert" className="mt-4">The database did not answer. Please reload in a moment.</p></Frame>;
  }

  const { totals } = stats;
  const headline = [
    ['Visits', totals.visits],
    ['Average time', duration(totals.average)],
    ['Visits that opened a CV', totals.cv],
    ['Chatbot questions', totals.chats]
  ];

  return (
    <Frame>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Period" className="flex rounded-md border border-slate-600 p-0.5">
          {RANGES.map((range) => (
            <Link
              key={range}
              href={`/stats?days=${range}`}
              prefetch={false}
              aria-current={range === days ? 'page' : undefined}
              className={`rounded px-3 py-1.5 text-sm ${range === days ? 'bg-slate-100 text-slate-900' : 'hover:text-white'}`}
            >
              {range} days
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <OwnVisits />
          <form action={logout}>
            <button className="text-sm underline underline-offset-4 hover:text-white">Sign out</button>
          </form>
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
        {headline.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-slate-400">{label}</dt>
            <dd className="text-2xl font-semibold text-white">{value}</dd>
          </div>
        ))}
      </dl>

      <DayChart days={stats.perDay} />

      <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
        <BarList title="Where they came from" note="Company link, or the site that sent them" rows={stats.sources} />
        <BarList title="Countries" note="Number of visits" rows={stats.countries.map((row) => ({ ...row, label: countryName(row.label) }))} />
        <BarList title="Planets entered" note="Number of visits" rows={stats.planets} />
        <BarList title="Time in each place" note="All visits together" rows={stats.time} format={duration} />
        <BarList title="Quick view sections read" note="Number of visits" rows={stats.sections} />
        <BarList title="CVs" note="Number of visits" rows={stats.cvs} />
        <BarList title="Contacts and links clicked" note="Number of visits" rows={stats.links} />
        <BarList title="Devices" note="Number of visits" rows={stats.devices} />
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold text-white">Latest visits</h2>
        <p className="text-sm text-slate-400">Open one to follow it step by step. Times are in Paris time.</p>
        <div className="mt-3">
          {stats.visits.length === 0 && <p className="text-slate-400">No visits in this period.</p>}
          {stats.visits.map((visit) => <Visit key={visit.id} visit={visit} />)}
        </div>
      </section>
    </Frame>
  );
}
