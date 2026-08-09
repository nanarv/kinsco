import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { completeOrderPayment } from '@/lib/orders';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (order.status === 'PAID') return NextResponse.json({ status: 'PAID' });

  await completeOrderPayment(orderId, { provider: 'mock' });
  return NextResponse.json({ status: 'PAID' });
}
