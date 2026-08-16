import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, createSessionToken } from '@/lib/adminAuth';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

function passwordsMatch(submitted: string, expected: string): boolean {
  // Hash both to fixed-length digests first — timingSafeEqual throws if the two
  // buffers differ in length, which submitted user input can't be trusted to match.
  const a = createHash('sha256').update(submitted).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const password = typeof body?.password === 'string' ? body.password : '';

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: 'Server is not configured' }, { status: 500 });
  }

  if (!password || !passwordsMatch(password, expected)) {
    // Failures are recorded, not just successes: with one shared password, a run of these
    // from one address is the only signal that someone is guessing at it.
    await recordAudit({
      action: AUDIT_ACTIONS.adminLoginFailed,
      actor: adminActor(req),
      summary: 'Failed admin sign-in',
    });
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }

  await recordAudit({ action: AUDIT_ACTIONS.adminLogin, actor: adminActor(req), summary: 'Admin signed in' });

  const token = await createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
