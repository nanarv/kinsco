import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOrderConfirmationEmail } from '@/lib/orderEmails';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

// Admin-only by virtue of src/proxy.ts, which 401s any unauthenticated /api/admin/* call.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, popUp: true },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  // Confirmations are only meaningful for an order that was actually paid for; sending one
  // for a PENDING_PAYMENT or CANCELED order would tell the customer something untrue.
  if (order.status !== 'PAID') {
    return NextResponse.json({ error: 'Only paid orders have a confirmation to send' }, { status: 409 });
  }

  const sent = await sendOrderConfirmationEmail(order);
  if (!sent) {
    // Leave confirmationEmailSentAt untouched so the row still shows as needing a resend.
    return NextResponse.json({ error: 'Email failed to send — check the mail credentials' }, { status: 502 });
  }

  await prisma.order.update({
    where: { id },
    data: { confirmationEmailSentAt: new Date() },
  });

  await recordAudit({
    action: AUDIT_ACTIONS.orderConfirmationResend,
    actor: adminActor(req),
    targetType: 'Order',
    targetId: id,
    summary: `Resent confirmation for ${order.pickupCode} to ${order.customerEmail}`,
    details: { popUp: order.popUp.name },
  });

  return NextResponse.json({ ok: true });
}
