import { redirect } from 'next/navigation';
import { CornerBar, MobileNav, Sidebar, Topbar } from '@/components/nav';
import { adminApi, ApiError } from '@/lib/api';
import { logout } from '@/app/actions';

async function currentEmail(): Promise<string> {
  try {
    const { admin } = await adminApi<{ admin: { email: string } }>('/v1/admin/me');
    return admin.email;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/logout');
    return 'admin';
  }
}

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const email = await currentEmail();
  return (
    <div className="min-h-dvh">
      <Topbar email={email} logout={logout} />
      <MobileNav />
      <div className="md:flex">
        <Sidebar email={email} websiteUrl={process.env.WEBSITE_URL} logout={logout} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1180px] px-4 py-6 md:px-6 md:py-4 2xl:px-8 2xl:py-5">
            <CornerBar />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
