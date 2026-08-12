import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Lets the pre-order page wait for the webhook to land after Stripe reports payment
 * complete. Returns the status and nothing else — the id is unguessable but it isn't a
 * credential, so this must not become a way to read a stranger's name or email.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  return NextResponse.json({ status: order.status });
}
