'use client';

import { useActionState } from 'react';
import { login, type FormState } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="mt-6 space-y-5">
      {state.error ? (
        <p role="alert" className="rounded-md border border-deny/25 bg-deny/8 px-3 py-2.5 text-[13px] text-deny">
          {state.error}
        </p>
      ) : null}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input h-10" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input h-10" />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary h-10 w-full text-[14px]">
        {pending ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
