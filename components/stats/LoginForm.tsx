'use client';

import { useActionState } from 'react';
import { login } from '@/app/stats/actions';

export default function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-6 max-w-sm space-y-4">
      <label className="block">
        <span className="text-sm">Password</span>
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          aria-describedby={error ? 'login-error' : undefined}
          className="mt-1 block w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2.5 text-white"
        />
      </label>
      {error && <p id="login-error" role="alert" className="text-amber-300">{error}</p>}
      <button disabled={pending} className="rounded-md bg-cyan-300 px-4 py-2.5 font-medium text-slate-950 hover:bg-white disabled:opacity-60">
        {pending ? 'Checking...' : 'Open statistics'}
      </button>
    </form>
  );
}
