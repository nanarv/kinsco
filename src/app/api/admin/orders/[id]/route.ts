import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOrderStatusEmail } from '@/lib/orderEmails';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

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

  const previous = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  const updated = await prisma.order.update({ where: { id }, data: { status }, include: { items: true, popUp: true } });

  if ((EMAILED_STATUSES as readonly string[]).includes(status)) {
    await sendOrderStatusEmail(updated, status as (typeof EMAILED_STATUSES)[number]);
  }

  // A status change is money moving, or being refused — the most consequential thing an admin
  // can do here. The action is named for what the console actually exposes (cancel); the
  // status that was set, and the one before it, are in the details.
  await recordAudit({
    action: AUDIT_ACTIONS.orderCancel,
    actor: adminActor(req),
    targetType: 'Order',
    targetId: id,
    summary: `Set order ${updated.pickupCode} to ${status} — $${(updated.totalCents / 100).toFixed(2)}, ${updated.customerEmail}`,
    details: { status, previousStatus: previous?.status, totalCents: updated.totalCents, popUp: updated.popUp.name },
  });

  return NextResponse.json(updated);
}
