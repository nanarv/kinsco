import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, publicActor, recordAudit } from '@/lib/audit';
import { CUSTOMER_SESSION_COOKIE, createSessionToken, hashPassword, publicCustomer } from '@/lib/customerAuth';

const EMAIL_RE = /.+@.+\..+/;
const MIN_PASSWORD_LENGTH = 8;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';

  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  if (password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` }, { status: 400 });
  }

  let customer;
  try {
    customer = await prisma.customer.create({ data: { email, name, passwordHash: hashPassword(password) } });
  } catch (err) {
    const isUniqueConflict = typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';
    if (!isUniqueConflict) throw err;
    return NextResponse.json({ error: 'An account with that email already exists' }, { status: 409 });
  }

  await recordAudit({
    action: AUDIT_ACTIONS.customerSignup,
    actor: publicActor(req, customer),
    targetType: 'Customer',
    targetId: customer.id,
    summary: `New customer account for ${customer.email}`,
  });

  const token = createSessionToken(customer.id, customer.tokenVersion);
  const res = NextResponse.json({ customer: publicCustomer(customer) }, { status: 201 });
  res.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
