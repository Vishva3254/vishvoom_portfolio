'use server';

import { redirect } from 'next/navigation';
import { signIn, signOut } from '@/lib/server/session';

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const attempt = form.get('password');
  if (typeof attempt !== 'string' || !attempt || attempt.length > 200) return 'Please type the password.';
  let result;
  try {
    result = await signIn(attempt);
  } catch (error) {
    console.error('Stats login failed:', error instanceof Error ? error.message : error);
    return 'The database did not answer. Please try again in a moment.';
  }
  if (result === 'locked') return 'Too many wrong tries. Please wait 15 minutes.';
  if (result === 'wrong') return 'That password is not right.';
  redirect('/stats');
}

export async function logout() {
  await signOut();
  redirect('/stats');
}
