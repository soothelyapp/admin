import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import { Logo } from '@/components/ui';
import { LoginForm } from './login-form';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  const googleClientId = process.env.NEXT_PUBLIC_ADMIN_GOOGLE_CLIENT_ID?.trim() || undefined;

  return (
    <div className="relative flex min-h-dvh flex-col bg-bg text-ink">
      <div aria-hidden className="login-grid pointer-events-none fixed inset-0" />

      <header className="relative z-10 flex items-center px-6 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-white">
            <Logo height={18} />
          </span>
          <span className="text-[16px] font-semibold tracking-tight">Soothely</span>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[400px]">
          <h1 className="mb-5 text-center text-[24px] font-semibold tracking-tight">Sign in to Soothely Admin</h1>

          <div className="card p-6 sm:p-7">
            <LoginForm googleClientId={googleClientId} />
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[13px] text-muted">
            <ShieldCheck size={15} weight="fill" className="shrink-0 text-allow" />
            <span>Admin access only. Ask an existing admin for an account.</span>
          </p>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-5 text-center text-[12.5px] text-muted">
        © {new Date().getFullYear()} Soothely
      </footer>
    </div>
  );
}
