'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeSlash, WarningCircle, CircleNotch, Warning } from '@phosphor-icons/react';
import { login, type FormState } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);

  return (
    <form action={action} className="mt-6 space-y-5" aria-busy={pending}>
      {state.error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-md border border-deny/25 bg-deny/8 px-3 py-2.5 text-[13px] text-deny">
          <WarningCircle size={18} weight="fill" className="mt-px shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          disabled={pending}
          className="input h-11"
          placeholder="you@soothely.app"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">Password</label>
        </div>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={pending}
            className="input h-11 pr-11"
            onKeyDown={(e) => setCapsOn(e.getModifierState('CapsLock'))}
            onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
            onBlur={() => setCapsOn(false)}
            aria-describedby={capsOn ? 'caps-warning' : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {capsOn ? (
          <p id="caps-warning" className="mt-2 flex items-center gap-1.5 text-[12.5px] text-[#9a6700] dark:text-[#f0b429]">
            <Warning size={14} weight="fill" /> Caps Lock is on.
          </p>
        ) : null}
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary h-11 w-full text-[14px]">
        {pending ? (
          <>
            <CircleNotch size={16} className="animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          'Sign in'
        )}
      </button>
    </form>
  );
}
