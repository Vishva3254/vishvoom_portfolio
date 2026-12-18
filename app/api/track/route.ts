import { hasDatabase } from '@/lib/server/db';
import { clientIp, createRateLimiter } from '@/lib/server/rateLimit';
import { isBot, parseReport, saveReport, type Report } from '@/lib/server/visits';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 16_000;
const isRateLimited = createRateLimiter(120, 10 * 60 * 1000);

const reply = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

function isOwnSite(request: Request) {
  try {
    return new URL(request.headers.get('origin') ?? '').host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** Vercel sends city names URL-encoded */
function decode(value: string | null) {
  if (!value) return null;
  try {
    return decodeURIComponent(value).slice(0, 100);
  } catch {
    return null;
  }
}

/** Saves anonymous visit statistics. The IP address is only used for the limit above, never stored. */
export async function POST(request: Request) {
  // Vercel's test deployments are not visits
  if (!hasDatabase || (process.env.VERCEL_ENV ?? 'production') !== 'production') return reply(503);
  if (!isOwnSite(request)) return reply(403);
  if (isRateLimited(clientIp(request.headers))) return reply(429);

  const userAgent = request.headers.get('user-agent') ?? '';
  if (isBot(userAgent) || request.headers.get('dnt') === '1') return reply(204);

  let report: Report | null = null;
  try {
    const raw = await request.text();
    if (raw.length <= MAX_BODY_BYTES) report = parseReport(JSON.parse(raw));
  } catch {
    // Malformed JSON is reported as an invalid request below
  }
  if (!report) return reply(400);

  try {
    await saveReport(report, {
      country: decode(request.headers.get('x-vercel-ip-country')),
      city: decode(request.headers.get('x-vercel-ip-city'))
    }, userAgent);
    return reply(204);
  } catch (error) {
    console.error('Saving a visit failed:', error instanceof Error ? error.message : error);
    return reply(500);
  }
}
