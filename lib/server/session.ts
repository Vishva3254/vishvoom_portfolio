import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { query } from './db';
import { clientIp } from './rateLimit';

const COOKIE = 'stats_session';
const SESSION_DAYS = 7;
const MIN_PASSWORD = 12;
const MAX_FAILURES = 5;

const password = process.env.STATS_PASSWORD ?? '';
export const hasPassword = password.length >= MIN_PASSWORD;

/** Changing the password also ends every open session */
const sign = (text: string) => createHmac('sha256', password).update(text).digest('hex');
/** Compared as hashes so neither content nor length shows in the timing */
const same = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function isSignedIn() {
  if (!hasPassword) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  if (!expires || !signature || !same(signature, sign(`session:${expires}`))) return false;
  return Number(expires) > Date.now();
}

export async function signIn(attempt: string): Promise<'ok' | 'wrong' | 'locked'> {
  if (!hasPassword) return 'wrong';
  // Counted in the database, since each server instance has its own memory. Kept as a keyed hash, not an address.
  const who = sign(`who:${clientIp(await headers())}`);
  await query(`DELETE FROM login_failures WHERE at < now() - interval '15 minutes'`);
  const [{ count }] = await query<{ count: number }>('SELECT count(*)::int AS count FROM login_failures WHERE who = $1', [who]);
  if (count >= MAX_FAILURES) return 'locked';
  if (!same(attempt, password)) {
    await query('INSERT INTO login_failures (who) VALUES ($1)', [who]);
    return 'wrong';
  }
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  (await cookies()).set(COOKIE, `${expires}.${sign(`session:${expires}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/stats',
    expires: new Date(expires)
  });
  return 'ok';
}

export async function signOut() {
  (await cookies()).delete({ name: COOKIE, path: '/stats' });
}
