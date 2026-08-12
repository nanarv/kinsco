import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOrderStatusEmail } from '@/lib/orderEmails';

const VALID_STATUSES = ['PENDING_PAYMENT', 'PAID', 'CANCELED', 'REFUNDED'];
// PENDING_PAYMENT is the initial state, not a transition worth emailing about.
const EMAILED_STATUSES = ['PAID', 'CANCELED', 'REFUNDED'] as const;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = body?.status;

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const updated = await prisma.order.update({ where: { id }, data: { status }, include: { items: true, popUp: true } });

  if ((EMAILED_STATUSES as readonly string[]).includes(status)) {
    await sendOrderStatusEmail(updated, status as (typeof EMAILED_STATUSES)[number]);
  }

  return NextResponse.json(updated);
}
