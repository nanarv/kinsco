import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { toCsv } from '@/lib/csv';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

function money(cents: number): string {
  return (cents / 100).toFixed(2);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: popUpId } = await params;

  const popUp = await prisma.popUp.findUnique({ where: { id: popUpId } });
  if (!popUp) return NextResponse.json({ error: 'Pop-up not found' }, { status: 404 });

  const orders = await prisma.order.findMany({
    // Same exclusion as the admin orders table: an order only exists once it's paid for, so
    // PENDING_PAYMENT can only be a pre-cutover row, and a packing list shouldn't have it.
    where: { popUpId, status: { not: 'PENDING_PAYMENT' } },
    include: { items: true },
    orderBy: { createdAt: 'asc' },
  });

  const header = [
    'Order ID',
    'Pickup Code',
    'Customer Name',
    'Customer Email',
    'Customer Phone',
    'Items',
    'Subtotal',
    'Tax',
    'Total',
    'Status',
    'Paid At',
    'Confirmation Email Sent At',
    'Created At',
  ];

  const rows = orders.map((o) => [
    o.id,
    o.pickupCode,
    o.customerName,
    o.customerEmail,
    o.customerPhone ?? '',
    o.items.map((i) => `${i.nameSnapshot} x${i.quantity} @ $${money(i.unitPriceCentsSnapshot)}`).join('; '),
    money(o.subtotalCents),
    money(o.taxCents),
    money(o.totalCents),
    o.status,
    o.paidAt ? o.paidAt.toISOString() : '',
    // Blank on a PAID row means the customer was never sent their pickup code.
    o.confirmationEmailSentAt ? o.confirmationEmailSentAt.toISOString() : '',
    o.createdAt.toISOString(),
  ]);

  const csv = toCsv([header, ...rows]);

  // Every export is a copy of the customer list leaving the system, which makes it worth a
  // line in the trail even though it changes nothing.
  await recordAudit({
    action: AUDIT_ACTIONS.ordersExport,
    actor: adminActor(req),
    targetType: 'PopUp',
    targetId: popUpId,
    summary: `Exported ${orders.length} order${orders.length === 1 ? '' : 's'} for “${popUp.name}” as CSV`,
    details: { orderCount: orders.length },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${popUp.slug}-orders.csv"`,
    },
  });
}
