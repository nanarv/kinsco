import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const label = typeof body?.label === 'string' ? body.label.trim() : '';
  if (!label) return NextResponse.json({ error: 'label is required' }, { status: 400 });

  const updated = await prisma.pickupSlot.update({ where: { id }, data: { label } });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const orderCount = await prisma.order.count({ where: { pickupSlotId: id } });
  if (orderCount > 0) {
    return NextResponse.json({ error: 'This slot has orders and cannot be deleted' }, { status: 409 });
  }

  await prisma.pickupSlot.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
