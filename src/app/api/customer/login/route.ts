import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, publicActor, recordAudit } from '@/lib/audit';
import { CUSTOMER_SESSION_COOKIE, createSessionToken, publicCustomer, verifyPassword } from '@/lib/customerAuth';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const customer = email ? await prisma.customer.findUnique({ where: { email } }) : null;
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    return NextResponse.json({ error: 'Incorrect email or password' }, { status: 401 });
  }

  await recordAudit({
    action: AUDIT_ACTIONS.customerLogin,
    actor: publicActor(req, customer),
    targetType: 'Customer',
    targetId: customer.id,
    summary: `Customer signed in as ${customer.email}`,
  });

  const token = createSessionToken(customer.id, customer.tokenVersion);
  const res = NextResponse.json({ customer: publicCustomer(customer) });
  res.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
