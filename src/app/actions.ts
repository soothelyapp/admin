'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { TOKEN_COOKIE, ApiError, adminApi, api } from '@/lib/api';

export type FormState = { error?: string; ok?: string };

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  try {
    const { token } = await api<{ token: string }>('/v1/admin/auth/login', { method: 'POST', body: { email, password } });
    (await cookies()).set(TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 12 * 60 * 60, // matches the backend's 12-hour admin token
    });
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Sign-in failed. Try again.' };
  }
  redirect('/');
}

export async function logout() {
  // End the session on the server too, so a copied cookie stops working.
  await adminApi('/v1/admin/auth/logout', { method: 'POST' }).catch(() => {});
  (await cookies()).delete(TOKEN_COOKIE);
  redirect('/login');
}

// Each action re-checks the session through the backend; the UI hiding a button is not security.
async function guarded(run: () => Promise<unknown>, done: string): Promise<FormState> {
  try {
    await run();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/logout');
    return { error: e instanceof ApiError ? e.message : 'Could not save. Try again.' };
  }
  revalidatePath('/');
  return { ok: done };
}

export async function addHelpline(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get('name') ?? '').trim();
  const number = String(form.get('number') ?? '').replace(/[\s-]/g, '');
  const note = String(form.get('note') ?? '').trim();
  if (!name || !number) return { error: 'Name and number are required.' };
  return guarded(
    () => adminApi('/v1/admin/helplines', { method: 'POST', body: { name, number, note, sortOrder: 50 } }),
    `${name} added. The app shows it on next launch.`,
  );
}

export async function setHelplineActive(id: string, isActive: boolean) {
  await guarded(() => adminApi(`/v1/admin/helplines/${id}`, { method: 'PATCH', body: { isActive } }), 'Saved');
}

export async function sendNotification(_prev: FormState, form: FormData): Promise<FormState> {
  const title = String(form.get('title') ?? '').trim();
  const body = String(form.get('body') ?? '').trim();
  const screen = String(form.get('screen') ?? '') || null;
  if (!title || !body) return { error: 'Write a title and a message.' };
  let result: { campaign: { sent: number; failed: number } } | undefined;
  const state = await guarded(async () => {
    result = await adminApi('/v1/admin/push', { method: 'POST', body: { title, body, screen } });
  }, 'Sent');
  revalidatePath('/notifications');
  if (state.error || !result) return state;
  const { sent, failed } = result.campaign;
  if (sent === 0 && failed === 0) return { error: 'Nobody to send to yet. Phones appear here once they allow notifications in an installed build.' };
  return { ok: `Sent to ${sent} ${sent === 1 ? 'phone' : 'phones'}${failed ? `, ${failed} failed` : ''}.` };
}

export async function saveSite(sectionKey: string, fieldKeys: string[], _prev: FormState, form: FormData): Promise<FormState> {
  const body: Record<string, string> = {};
  for (const k of fieldKeys) body[k] = String(form.get(k) ?? '').trim();
  const result = await guarded(
    () => adminApi(`/v1/admin/site/${sectionKey}`, { method: 'PATCH', body }),
    'Saved. Live on the site on its next load.',
  );
  revalidatePath('/website', 'layout');
  return result;
}
