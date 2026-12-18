import { cookies } from 'next/headers';

// Runs on the admin server only. The admin token lives in an httpOnly cookie, so
// browser JavaScript never sees it; every call to the backend happens here.

export const TOKEN_COOKIE = 'soothely_admin';
export const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      cache: 'no-store',
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'offline', `Cannot reach the backend at ${API_URL}. Is it running?`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error?.code ?? 'http_error', data.error?.message ?? `HTTP ${res.status}`);
  return data as T;
}

export async function getToken() {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

/** Calls an admin route with the signed-in admin's token. */
export async function adminApi<T>(path: string, init: { method?: string; body?: unknown } = {}) {
  const token = await getToken();
  if (!token) throw new ApiError(401, 'unauthorized', 'Sign-in required');
  return api<T>(path, { ...init, token });
}

export type Stats = {
  users: number;
  onboarded: number;
  onboardingRate: number;
  newThisWeek: number;
  activeThisWeek: number;
  byGoal: { key: string; n: number }[];
  byPalette: { key: string; n: number }[];
};

export type Metric =
  | { kind: 'scalar'; key: string; label: string; group: string; source: 'live'; value: number }
  | { kind: 'breakdown'; key: string; label: string; group: string; source: 'live'; rows: { key: string; label: string; n: number }[] }
  | { kind: 'planned'; key: string; label: string; group: string; source: 'events'; note: string };

export type SiteSections = Record<string, Record<string, string>>;

export type PushCampaign = {
  id: string;
  title: string;
  body: string;
  screen: string | null;
  sent: number;
  failed: number;
  createdAt: string;
};

export type PushOverview = { audience: number; screens: string[]; campaigns: PushCampaign[] };

export type StateOption = {
  code: string;
  name: string;
};

export type Helpline = {
  id: string;
  name: string;
  note: string;
  number: string;
  display: string | null;
  sortOrder: number;
  isActive: boolean;
  state: string | null;
  sourceUrl: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WaitlistItem = {
  id: string;
  email: string;
  source: string | null;
  createdAt: string;
};

export type WaitlistPageData = {
  total: number;
  items: WaitlistItem[];
  next: string | null;
};

export type TrendCounts = {
  newUsers: number;
  onboarded: number;
  accounts: number;
  active: number;
  resets: number;
  walks: number;
  reads: number;
  pushes: number;
  winbackEmails: number;
  campaignPush: number;
  campaignPushFailed: number;
  campaignEmail: number;
  campaignEmailFailed: number;
  waitlist: number;
};

export type TrendKey = keyof TrendCounts;

export type TrendPoint = { day: string } & TrendCounts;

export type TrendFunnel = {
  joined: number;
  onboarded: number;
  account: number;
  returned: number;
};

export type Trends = {
  days: number;
  from: string;
  to: string;
  activeSince: string | null;
  series: TrendPoint[];
  totals: TrendCounts;
  previous: TrendCounts;
  funnel: TrendFunnel;
};
