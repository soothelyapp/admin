import { NextResponse, type NextRequest } from 'next/server';
import { API_URL, getToken } from '@/lib/api';

/** Streams the early-list CSV from the backend using the admin's httpOnly session cookie. */
export async function GET(request: NextRequest) {
  const token = await getToken();
  if (!token) {
    return NextResponse.json({ error: 'Sign-in required' }, { status: 401 });
  }

  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  const target = new URL(`${API_URL}/v1/admin/waitlist.csv`);
  if (q) target.searchParams.set('q', q);

  let res: Response;
  try {
    res = await fetch(target, {
      cache: 'no-store',
      headers: { authorization: `Bearer ${token}` },
    });
  } catch {
    return NextResponse.json({ error: `Cannot reach the backend at ${API_URL}.` }, { status: 502 });
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return new NextResponse(text || `HTTP ${res.status}`, {
      status: res.status,
      headers: { 'content-type': res.headers.get('content-type') ?? 'text/plain; charset=utf-8' },
    });
  }

  const csv = await res.arrayBuffer();
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="soothely-early-list.csv"',
      'cache-control': 'no-store',
    },
  });
}
