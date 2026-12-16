'use client';

import Script from 'next/script';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { Eye, EyeSlash, WarningCircle, CircleNotch, Warning } from '@phosphor-icons/react';
import { cn } from '@/lib/format';
import { login, loginWithGoogle, type FormState } from '../actions';

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleAccountsId = {
  initialize: (config: {
    client_id: string;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      width?: number;
    },
  ) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function LoginForm({ googleClientId }: { googleClientId?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const [googlePending, startGoogleTransition] = useTransition();
  const [googleError, setGoogleError] = useState<string | undefined>();
  const [lastSource, setLastSource] = useState<'password' | 'google'>('password');
  const [scriptFailed, setScriptFailed] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);

  const btnRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const isPending = pending || googlePending;
  const alertError = lastSource === 'google' ? googleError : (state.error ?? googleError);

  const handleCredential = (response: GoogleCredentialResponse) => {
    const cred = response.credential;
    if (!cred) {
      setLastSource('google');
      setGoogleError('Google sign-in did not return a credential.');
      return;
    }
    setLastSource('google');
    setGoogleError(undefined);
    startGoogleTransition(async () => {
      const res = await loginWithGoogle(cred);
      if (res?.error) setGoogleError(res.error);
    });
  };

  const handleCredentialRef = useRef(handleCredential);
  useEffect(() => {
    handleCredentialRef.current = handleCredential;
  });

  useEffect(() => {
    if (!gsiReady || scriptFailed || !googleClientId) return;
    const gsi = window.google?.accounts?.id;
    const el = btnRef.current;
    if (!gsi || !el) return;

    const draw = () => {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'filled_black' : 'outline';
      const width = Math.min(400, Math.max(200, Math.floor(el.clientWidth || 344)));
      el.innerHTML = '';
      gsi.renderButton(el, {
        type: 'standard',
        theme,
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width,
      });
    };

    if (!initializedRef.current) {
      gsi.initialize({
        client_id: googleClientId,
        ux_mode: 'popup',
        auto_select: false,
        callback: (response) => handleCredentialRef.current(response),
      });
      initializedRef.current = true;
    }
    draw();

    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(draw) : null;
    ro?.observe(el);

    return () => {
      mo.disconnect();
      ro?.disconnect();
    };
  }, [gsiReady, scriptFailed, googleClientId]);

  const showGoogle = Boolean(googleClientId) && !scriptFailed;

  return (
    <div className="space-y-5" aria-busy={isPending}>
      {alertError ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-md border border-deny/25 bg-deny/8 px-3 py-2.5 text-[13px] text-deny">
          <WarningCircle size={18} weight="fill" className="mt-px shrink-0" />
          <span>{alertError}</span>
        </div>
      ) : null}

      {showGoogle ? (
        <>
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onReady={() => {
              if (!window.google?.accounts?.id) {
                setScriptFailed(true);
              } else {
                setGsiReady(true);
              }
            }}
            onError={() => setScriptFailed(true)}
          />
          <div>
            <div
              ref={btnRef}
              className={cn(
                'flex min-h-[40px] w-full items-center justify-center overflow-hidden rounded',
                isPending && 'pointer-events-none opacity-50',
              )}
            />
            {googlePending ? (
              <div className="mt-2 flex items-center justify-center gap-1.5 text-[12.5px] text-muted" role="status">
                <CircleNotch size={14} className="animate-spin" aria-hidden="true" />
                <span>Signing in with Google…</span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3 text-[12px] text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            <span>or</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}

      <form
        action={action}
        onSubmit={() => {
          setLastSource('password');
          setGoogleError(undefined);
        }}
        className="space-y-5"
      >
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
            autoFocus={!showGoogle}
            disabled={isPending}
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
              disabled={isPending}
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
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted transition-colors hover:text-ink"
            >
              {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {capsOn ? (
            <p id="caps-warning" className="mt-2 flex items-center gap-1.5 text-[12.5px] text-hold">
              <Warning size={14} weight="fill" /> Caps Lock is on.
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={isPending} className="btn btn-primary h-11 w-full text-[14px]">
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
    </div>
  );
}
