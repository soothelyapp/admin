import Image from 'next/image';
import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import { Logo } from '@/components/ui';
import { LoginForm } from './login-form';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel — Sooth, floating on the night sea (brand mascot guidelines). */}
      <aside className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-12 sooth-sea">
        <div className="relative z-10">
          <span className="text-[18px] font-semibold tracking-tight text-white">Soothely</span>
          <span className="ml-2 align-middle text-[12px] font-medium uppercase tracking-wider text-white/50">Admin</span>
        </div>

        <div className="relative z-10 grid flex-1 place-items-center py-8">
          <Image
            src="/sooth-mark.svg"
            alt="Sooth, the Soothely turtle"
            width={461}
            height={274}
            unoptimized
            priority
            className="sooth-float w-[78%] max-w-[440px] drop-shadow-2xl"
          />
        </div>

        <div className="relative z-10 max-w-sm">
          <h2 className="text-[26px] font-semibold leading-tight tracking-tight text-white xl:text-[30px]">
            The calm behind the app.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-white/70">
            Manage helplines and content, write to everyone, and see how people use Soothely — all from here.
          </p>
        </div>
      </aside>

      {/* Sign-in form. */}
      <main className="flex flex-col items-center justify-center bg-bg px-5 py-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <Logo height={28} />
            <span className="text-[18px] font-semibold tracking-tight">Soothely</span>
            <span className="chip bg-surface-2 text-muted">Admin</span>
          </div>

          <div className="card p-7 sm:p-8">
            <h1 className="text-[22px] font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-[14px] text-muted">Sign in to the Soothely admin.</p>
            <LoginForm />
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-[13px] text-muted">
            <ShieldCheck size={15} weight="fill" className="text-allow" />
            Admin access only. Ask an existing admin for an account.
          </p>
        </div>
      </main>
    </div>
  );
}
