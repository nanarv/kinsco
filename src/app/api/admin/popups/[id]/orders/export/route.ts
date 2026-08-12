import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { toCsv } from '@/lib/csv';

function money(cents: number): string {
  return (cents / 100).toFixed(2);
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: popUpId } = await params;

  const popUp = await prisma.popUp.findUnique({ where: { id: popUpId } });
  if (!popUp) return NextResponse.json({ error: 'Pop-up not found' }, { status: 404 });

  const orders = await prisma.order.findMany({
    where: { popUpId },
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

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${popUp.slug}-orders.csv"`,
    },
  });
}
