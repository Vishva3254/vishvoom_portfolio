/** Anonymous visit statistics, sent to this site's own /api/track and shown on /stats. */

const ENDPOINT = '/api/track';
const SEND_AFTER_MS = 2000;
const MAX_PER_REQUEST = 50;
const OFF_KEY = 'stats.off';
/** Joins the pages of one visit. Forgotten when the tab is closed. */
const VISIT_KEY = 'stats.visit';

type Data = Record<string, string | number>;
interface Visit { id: string; referrer: string | null; source: string | null }

const queue: { name: string, data?: Data }[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let refused = false;
let visit: Visit | undefined;

function currentVisit(): Visit {
  if (visit) return visit;
  try {
    const saved = sessionStorage.getItem(VISIT_KEY);
    if (saved) return (visit = JSON.parse(saved) as Visit);
  } catch {
    // Storage is blocked, so each page counts as its own visit
  }
  const from = document.referrer ? new URL(document.referrer).host.replace(/^www\./, '') : '';
  visit = {
    id: crypto.randomUUID(),
    referrer: from && from !== window.location.host ? from : null,
    source: new URLSearchParams(window.location.search).get('utm_source')?.slice(0, 100) || null
  };
  try {
    sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    // As above
  }
  return visit;
}

export function track(name: string, data?: Data) {
  if (typeof window === 'undefined' || refused || isTrackingOff() || window.location.pathname.startsWith('/stats')) return;
  queue.push({ name, data });
  timer ??= setTimeout(send, SEND_AFTER_MS);
}

/** Also called as the page closes, which is why the request is allowed to outlive it */
export function send() {
  clearTimeout(timer);
  timer = undefined;
  if (isTrackingOff()) queue.length = 0;
  while (queue.length) {
    const body = JSON.stringify({
      visit: currentVisit().id,
      referrer: currentVisit().referrer,
      source: currentVisit().source,
      events: queue.splice(0, MAX_PER_REQUEST)
    });
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then((response) => {
        // Statistics are not set up on this server, so stop asking
        if (response.status === 503) refused = true;
      })
      .catch(() => undefined);
  }
}

let place: string | null = null;
let since = 0;

/** Reports the time spent in the current place since the last report */
export function reportTime() {
  if (!place || !since) return;
  const seconds = Math.round((performance.now() - since) / 1000);
  since = 0;
  if (seconds > 0) track('time-spent', { place, seconds });
}

export function resumeTime() {
  if (place && !since) since = performance.now();
}

/** Where the visitor is now: a planet, open space or the quick view */
export function setPlace(next: string) {
  if (next === place) return;
  reportTime();
  place = next;
  since = document.visibilityState === 'visible' ? performance.now() : 0;
}

export function isTrackingOff() {
  try {
    return navigator.doNotTrack === '1' || localStorage.getItem(OFF_KEY) !== null;
  } catch {
    return false;
  }
}

export function setTrackingOff(off: boolean) {
  try {
    if (off) localStorage.setItem(OFF_KEY, '1');
    else localStorage.removeItem(OFF_KEY);
  } catch {
    // Storage is blocked in this browser, so there is nothing to remember the choice in
  }
}
