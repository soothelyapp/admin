'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { TOKEN_COOKIE, ApiError, adminApi, api } from '@/lib/api';
import { parseFeeling } from '@/lib/feelings';

export type FormState = { error?: string; ok?: string };

async function setAdminCookie(token: string) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 12 * 60 * 60, // matches the backend's 12-hour admin token
  });
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  try {
    const { token } = await api<{ token: string }>('/v1/admin/auth/login', { method: 'POST', body: { email, password } });
    await setAdminCookie(token);
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Sign-in failed. Try again.' };
  }
  redirect('/');
}

export async function loginWithGoogle(credential: string): Promise<FormState> {
  const idToken = typeof credential === 'string' ? credential.trim() : '';
  if (!idToken) return { error: 'Google sign-in did not return a credential.' };
  try {
    const { token } = await api<{ token: string }>('/v1/admin/auth/google', { method: 'POST', body: { idToken } });
    await setAdminCookie(token);
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Google sign-in failed. Try again.' };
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
  const state = String(form.get('state') ?? '').trim() || null;
  const display = String(form.get('display') ?? '').trim() || null;
  const sourceUrl = String(form.get('sourceUrl') ?? '').trim() || null;
  if (!name || !number) return { error: 'Name and number are required.' };
  const result = await guarded(
    () =>
      adminApi('/v1/admin/helplines', {
        method: 'POST',
        body: {
          name,
          number,
          note,
          display,
          state,
          sourceUrl,
          sortOrder: 50,
          ...(state ? { verified: false } : {}),
        },
      }),
    `${name} added. The app shows it on next launch.`,
  );
  revalidatePath('/helplines');
  return result;
}

export async function setHelplineActive(id: string, isActive: boolean) {
  await guarded(
    () => adminApi(`/v1/admin/helplines/${encodeURIComponent(id)}`, { method: 'PATCH', body: { isActive } }),
    'Saved',
  );
  revalidatePath('/helplines');
}

export async function setHelplineVerified(id: string, verified: boolean) {
  await guarded(
    () => adminApi(`/v1/admin/helplines/${encodeURIComponent(id)}`, { method: 'PATCH', body: { verified } }),
    'Saved',
  );
  revalidatePath('/helplines');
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
  if (result.ok && !(await refreshWebsite())) {
    return { ok: 'Saved. The website could not be refreshed now, so it will show the change within the hour.' };
  }
  return result;
}

/** The marketing site caches this content; ask it to drop the cache so the save shows on its next load. */
async function refreshWebsite(): Promise<boolean> {
  const site = process.env.WEBSITE_URL?.replace(/\/$/, '');
  const secret = process.env.WEBSITE_REVALIDATE_SECRET;
  if (!site || !secret) return false;
  try {
    const res = await fetch(`${site}/api/revalidate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/* ---------------- Content (F43): reads, thoughts, affirmations ---------------- */

type ContentType = 'read' | 'thought' | 'affirmation';
const CONTENT_PATHS = ['/content'];
function revalidateContent() {
  for (const p of CONTENT_PATHS) revalidatePath(p);
}

/** Add a thought or affirmation (one line of text). */
export async function addText(type: ContentType, _prev: FormState, form: FormData): Promise<FormState> {
  const text = String(form.get('text') ?? '').trim();
  if (!text) return { error: 'Write the text first.' };
  if (text.length > 240) return { error: 'Keep it to 240 characters.' };
  const feeling = type === 'thought' ? parseFeeling(form.get('feeling')) : undefined;
  const data = feeling ? { text, feeling } : { text };
  const state = await guarded(
    () => adminApi('/v1/admin/content', { method: 'POST', body: { type, status: 'published', data } }),
    'Added and published.',
  );
  revalidateContent();
  return state;
}

/** Edit the text of a thought or affirmation. */
export async function editText(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const text = String(form.get('text') ?? '').trim();
  if (!text) return { error: 'Text cannot be empty.' };
  if (text.length > 240) return { error: 'Keep it to 240 characters.' };
  const feeling = parseFeeling(form.get('feeling'));
  const data = feeling ? { text, feeling } : { text };
  const state = await guarded(() => adminApi(`/v1/admin/content/${id}`, { method: 'PATCH', body: { data } }), 'Saved.');
  revalidateContent();
  return state;
}

/** Create or edit a read. Body is one paragraph per line. */
export async function saveRead(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const title = String(form.get('title') ?? '').trim();
  const topic = String(form.get('topic') ?? '').trim();
  const icon = String(form.get('icon') ?? '').trim() || 'book-outline';
  const dek = String(form.get('dek') ?? '').trim();
  const minutes = Number(form.get('minutes') ?? 0);
  const body = String(form.get('body') ?? '').split('\n').map((p) => p.trim()).filter(Boolean);
  if (!title || !topic) return { error: 'Title and topic are required.' };
  if (!minutes || minutes < 1 || minutes > 60) return { error: 'Reading time must be 1–60 minutes.' };
  if (body.length === 0) return { error: 'Add at least one paragraph.' };
  const data = { title, topic, icon, dek, minutes, body };
  const state = await guarded(
    () =>
      id
        ? adminApi(`/v1/admin/content/${id}`, { method: 'PATCH', body: { data } })
        : adminApi('/v1/admin/content', { method: 'POST', body: { type: 'read', status: 'published', data } }),
    id ? 'Saved.' : 'Read created and published.',
  );
  revalidateContent();
  return state;
}

/** Draft → published → archived. Archiving keeps old favourites valid (the id never changes). */
export async function setContentStatus(id: string, status: 'draft' | 'published' | 'archived') {
  const state = await guarded(() => adminApi(`/v1/admin/content/${id}`, { method: 'PATCH', body: { status } }), 'Saved');
  revalidateContent();
  return state;
}

/* ---------------- Onboarding option labels (F43) ---------------- */

/** Rename one onboarding choice. Empty puts the original label back. */
export async function saveOptionLabel(group: string, key: string, _prev: FormState, form: FormData): Promise<FormState> {
  const label = String(form.get('label') ?? '').trim();
  const state = await guarded(
    () => adminApi(`/v1/admin/options/${group}/${encodeURIComponent(key)}`, { method: 'PATCH', body: { label: label || null } }),
    label ? 'Label saved.' : 'Reset to the default.',
  );
  revalidatePath('/options');
  return state;
}

/* ---------------- Guided-reset narration (F20–F22) ---------------- */

/** Mints a short-lived backend upload URL so large files skip Vercel's 4.5 MB request limit. */
export async function getAudioUploadTicket(
  feeling: string,
  voice: string,
  duration: number | null,
): Promise<{ uploadUrl?: string; error?: string }> {
  try {
    const { uploadUrl } = await adminApi<{ uploadUrl: string; expiresAt: string }>(
      `/v1/admin/audio/${encodeURIComponent(feeling)}/${encodeURIComponent(voice)}/ticket`,
      { method: 'POST', body: duration ? { duration } : {} },
    );
    return { uploadUrl };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/logout');
    return { error: e instanceof ApiError ? e.message : 'Could not start upload. Try again.' };
  }
}

export async function setAudioStatus(feeling: string, voice: string, status: 'draft' | 'published'): Promise<FormState> {
  const state = await guarded(
    () => adminApi(`/v1/admin/audio/${encodeURIComponent(feeling)}/${encodeURIComponent(voice)}`, { method: 'PATCH', body: { status } }),
    status === 'published' ? 'Published. Phones get it next time the app opens.' : 'Unpublished. The app goes back to the demo narration.',
  );
  revalidatePath('/audio');
  return state;
}

/* ---------------- Promotional email (F46, full admins only) ---------------- */

function emailBody(form: FormData) {
  const subject = String(form.get('subject') ?? '').trim();
  const body = String(form.get('body') ?? '').trim();
  const buttonLabel = String(form.get('buttonLabel') ?? '').trim();
  const buttonUrl = String(form.get('buttonUrl') ?? '').trim();
  const out: Record<string, string> = { subject, body };
  if (buttonLabel || buttonUrl) {
    out.buttonLabel = buttonLabel;
    out.buttonUrl = buttonUrl;
  }
  return { subject, body, buttonLabel, buttonUrl, payload: out };
}

export async function sendTestEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const { subject, body, buttonLabel, buttonUrl, payload } = emailBody(form);
  if (!subject || !body) return { error: 'Write a subject and a message.' };
  if (!!buttonLabel !== !!buttonUrl) return { error: 'Give the button both a label and an https link, or neither.' };
  let to: string | undefined;
  const state = await guarded(async () => {
    const r = await adminApi<{ sentTo: string }>('/v1/admin/email/test', { method: 'POST', body: payload });
    to = r.sentTo;
  }, 'Test sent');
  if (state.error) return state;
  return { ok: `Test email sent to ${to}.` };
}

export async function sendEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const { subject, body, buttonLabel, buttonUrl, payload } = emailBody(form);
  if (!subject || !body) return { error: 'Write a subject and a message.' };
  if (!!buttonLabel !== !!buttonUrl) return { error: 'Give the button both a label and an https link, or neither.' };
  // Optional list from an uploaded CSV. The backend still only emails verified, opted-in people on it.
  let recipients: string[] | undefined;
  const raw = String(form.get('recipients') ?? '');
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.some((e) => typeof e !== 'string')) return { error: 'The uploaded list could not be read. Upload the CSV again.' };
      recipients = parsed as string[];
    } catch {
      return { error: 'The uploaded list could not be read. Upload the CSV again.' };
    }
  }
  let audience: number | undefined;
  let listed: number | null = null;
  const state = await guarded(async () => {
    const r = await adminApi<{ campaign: { audience: number }; listed: number | null }>('/v1/admin/email', {
      method: 'POST',
      body: recipients ? { ...payload, recipients } : payload,
    });
    audience = r.campaign.audience;
    listed = r.listed;
  }, 'Sending');
  if (!state.error && listed !== null && audience === 0) {
    revalidatePath('/email');
    return { error: `None of the ${listed} addresses in your file are verified, opted-in members, so nothing was sent.` };
  }
  revalidatePath('/email');
  if (state.error) return state;
  if (audience === 0) return { error: 'Nobody has opted in to email yet, so nothing was sent.' };
  return { ok: `Sending to ${audience} ${audience === 1 ? 'person' : 'people'}. Delivery counts appear below.` };
}

/** One form, two buttons: "Send test to me" and "Send to everyone". */
export async function submitEmail(_prev: FormState, form: FormData): Promise<FormState> {
  return String(form.get('intent') ?? '') === 'test' ? sendTestEmail(_prev, form) : sendEmail(_prev, form);
}

/* ---------------- Website early list (waitlist, full admins only) ---------------- */

export async function removeWaitlistEntry(_prev: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get('id') ?? '').trim();
  if (!id) return { error: 'Missing entry id.' };
  const state = await guarded(
    () => adminApi(`/v1/admin/waitlist/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    'Removed from the early list.',
  );
  revalidatePath('/waitlist');
  return state;
}
