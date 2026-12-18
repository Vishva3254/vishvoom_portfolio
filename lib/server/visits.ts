import { query } from './db';

const RETENTION_DAYS = 180;
const MAX_EVENTS_PER_VISIT = 500;
const MAX_EVENTS_PER_REQUEST = 50;
const MAX_TEXT = 100;
const MAX_SECONDS = 3600;

/** What the site may report, and the details that go with it. Anything else is refused. */
const EVENTS: Record<string, string[]> = {
  'page': ['path'],
  'start-3d': [],
  'planet': ['planet'],
  'tab': ['planet', 'tab'],
  'time-spent': ['place', 'seconds'],
  'section-read': ['section'],
  'cv': ['language', 'action'],
  'contact': ['by'],
  'link': ['to'],
  'chat-opened': [],
  'chat-question': []
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface VisitEvent { name: string; data: Record<string, string | number> }
export interface Report { visit: string; referrer: string | null; source: string | null; events: VisitEvent[] }

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_TEXT && !value.includes('\0');
const optionalText = (value: unknown) => (isText(value) ? value : null);

function parseEvent(input: unknown): VisitEvent | null {
  const { name, data } = (input ?? {}) as { name?: unknown, data?: Record<string, unknown> };
  if (typeof name !== 'string' || !Object.hasOwn(EVENTS, name)) return null;
  const clean: VisitEvent['data'] = {};
  for (const key of EVENTS[name]) {
    const value = data?.[key];
    if (key === 'seconds') {
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return null;
      clean[key] = Math.min(value, MAX_SECONDS);
    } else if (isText(value)) clean[key] = value;
    else return null;
  }
  return { name, data: clean };
}

export function parseReport(body: unknown): Report | null {
  const { visit, referrer, source, events } = (body ?? {}) as Record<string, unknown>;
  if (typeof visit !== 'string' || !UUID.test(visit)) return null;
  if (!Array.isArray(events) || events.length === 0 || events.length > MAX_EVENTS_PER_REQUEST) return null;
  const clean = events.map(parseEvent);
  if (clean.some((event) => event === null)) return null;
  return { visit, referrer: optionalText(referrer), source: optionalText(source), events: clean as VisitEvent[] };
}

export const isBot = (userAgent: string) =>
  !userAgent || /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python|monitor/i.test(userAgent);

function describeBrowser(userAgent: string) {
  const has = (pattern: RegExp) => pattern.test(userAgent);
  const device = has(/iPad|Tablet|Android(?!.*Mobile)/i) ? 'Tablet' : has(/Mobi|iPhone/i) ? 'Phone' : 'Computer';
  const browser = has(/Edg/) ? 'Edge'
    : has(/OPR|Opera/) ? 'Opera'
    : has(/SamsungBrowser/) ? 'Samsung Internet'
    : has(/Firefox|FxiOS/) ? 'Firefox'
    : has(/Chrome|CriOS/) ? 'Chrome'
    : has(/Safari/) ? 'Safari' : 'Other';
  return { device, browser };
}

export async function saveReport(report: Report, place: { country: string | null, city: string | null }, userAgent: string) {
  const { device, browser } = describeBrowser(userAgent);
  const created = await query(
    `INSERT INTO visits (id, country, city, device, browser, referrer, source) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO NOTHING RETURNING id`,
    [report.visit, place.country, place.city, device, browser, report.referrer, report.source]
  );
  await query(
    `INSERT INTO events (visit_id, name, data)
     SELECT $1::uuid, item->>'name', item->'data' FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS list(item, position)
     WHERE (SELECT count(*) FROM events WHERE visit_id = $1::uuid) < $3::int
     ORDER BY position`,
    [report.visit, JSON.stringify(report.events), MAX_EVENTS_PER_VISIT]
  );
  if (created.length) await query('DELETE FROM visits WHERE started < now() - make_interval(days => $1::int)', [RETENTION_DAYS]);
}

export interface Count { label: string; count: number }
export interface VisitRow {
  id: string;
  started: string;
  country: string | null;
  city: string | null;
  device: string;
  browser: string;
  referrer: string | null;
  source: string | null;
  seconds: number;
  events: { time: string, name: string, data: Record<string, string | number> }[];
}

const ZONE = `'Europe/Paris'`;
const TODAY = `date_trunc('day', now() AT TIME ZONE ${ZONE})`;
const FIRST_DAY = `(${TODAY} - make_interval(days => $1::int - 1))`;
/** Visits that began on one of the last $1 days, today included */
const RECENT = `visits.started >= ${FIRST_DAY} AT TIME ZONE ${ZONE}`;
/** Waiting for the planets to load is not time spent on the site */
const ACTIVE = `name = 'time-spent' AND data->>'place' <> 'Loading screen'`;
const SECONDS = `coalesce(sum((data->>'seconds')::int) FILTER (WHERE ${ACTIVE}), 0)::int`;

const topVisits = (column: string, days: number) => query<Count>(
  `SELECT ${column} AS label, count(*)::int AS count FROM visits WHERE ${RECENT} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`, [days]);

/** Counts visits rather than clicks, so one keen visitor does not count ten times */
const topEvents = (names: string[], label: string, days: number) => query<Count>(
  `SELECT ${label} AS label, count(DISTINCT visit_id)::int AS count FROM events JOIN visits ON visits.id = visit_id
   WHERE ${RECENT} AND name = ANY($2::text[]) GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 12`, [days, names]);

export async function loadStats(days: number) {
  const [[totals], perDay, countries, sources, devices, planets, sections, time, cvs, links, visits] = await Promise.all([
    query<{ visits: number, average: number, cv: number, chats: number }>(
      `WITH each AS (
         SELECT visits.id, ${SECONDS} AS seconds, bool_or(name = 'cv') AS cv, count(*) FILTER (WHERE name = 'chat-question') AS chats
         FROM visits LEFT JOIN events ON visit_id = visits.id WHERE ${RECENT} GROUP BY visits.id)
       SELECT count(*)::int AS visits, coalesce(avg(seconds), 0)::int AS average,
              (count(*) FILTER (WHERE cv))::int AS cv, coalesce(sum(chats), 0)::int AS chats FROM each`, [days]),
    query<Count>(
      `SELECT to_char(day, 'YYYY-MM-DD') AS label, count(visits.id)::int AS count
       FROM generate_series(${FIRST_DAY}, ${TODAY}, interval '1 day') AS day
       LEFT JOIN visits ON date_trunc('day', visits.started AT TIME ZONE ${ZONE}) = day GROUP BY day ORDER BY day`, [days]),
    topVisits(`coalesce(country, 'Unknown')`, days),
    topVisits(`coalesce(source, referrer, 'Direct link')`, days),
    topVisits('device', days),
    topEvents(['planet'], `data->>'planet'`, days),
    topEvents(['section-read'], `data->>'section'`, days),
    query<Count>(
      `SELECT data->>'place' AS label, sum((data->>'seconds')::int)::int AS count FROM events JOIN visits ON visits.id = visit_id
       WHERE ${RECENT} AND ${ACTIVE} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 12`, [days]),
    topEvents(['cv'], `(data->>'language') || ', ' || (data->>'action')`, days),
    topEvents(['link', 'contact'], `coalesce(data->>'to', data->>'by')`, days),
    query<VisitRow>(
      `SELECT visits.id, to_char(started AT TIME ZONE ${ZONE}, 'DD Mon, HH24:MI') AS started,
              country, city, device, browser, referrer, source, ${SECONDS} AS seconds,
              coalesce(json_agg(json_build_object('time', to_char(at AT TIME ZONE ${ZONE}, 'HH24:MI:SS'), 'name', name, 'data', data)
                ORDER BY events.id) FILTER (WHERE events.id IS NOT NULL), '[]') AS events
       FROM visits LEFT JOIN events ON visit_id = visits.id WHERE ${RECENT}
       GROUP BY visits.id ORDER BY visits.started DESC LIMIT 50`, [days])
  ]);
  return { totals, perDay, countries, sources, devices, planets, sections, time, cvs, links, visits };
}
