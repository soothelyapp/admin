import { redirect } from 'next/navigation';
import { ApiError, adminApi } from './api';

// Server-only helper. A rejected token sends the admin to sign in; other errors
// are returned so the page can show the reason instead of crashing.
export async function load<T>(path: string): Promise<{ data?: T; error?: string }> {
  try {
    return { data: await adminApi<T>(path) };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/logout');
    return { error: e instanceof ApiError ? e.message : 'Could not load this section.' };
  }
}
