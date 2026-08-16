import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/adminAuth';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  await recordAudit({ action: AUDIT_ACTIONS.adminLogout, actor: adminActor(req), summary: 'Admin signed out' });

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_SESSION_COOKIE);
  return res;
}
