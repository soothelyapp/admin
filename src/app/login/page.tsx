import { Logo } from '@/components/ui';
import { LoginForm } from './login-form';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-3">
        <Logo height={72} />
        <div className="flex items-center gap-2">
          <span className="text-[20px] font-semibold tracking-tight">Soothely</span>
          <span className="chip bg-surface-2 text-muted">Admin</span>
        </div>
      </div>

      <div className="card w-full max-w-[400px] p-8">
        <h1 className="text-[22px] font-semibold tracking-tight">Log in</h1>
        <p className="mt-1 text-[14px] text-muted">Manage helplines and content, and see how people use the app.</p>
        <LoginForm />
      </div>

      <p className="mt-6 text-[13px] text-muted">Admin access only. Ask an existing admin for an account.</p>
    </div>
  );
}
