import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Safe to hard-delete: OrderItem snapshots name/price at purchase time, so removing
  // an item from a future event never touches historical orders.
  await prisma.popUpOrderableItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
