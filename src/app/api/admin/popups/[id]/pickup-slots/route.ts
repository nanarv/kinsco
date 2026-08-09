import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: popUpId } = await params;
  const body = await req.json().catch(() => null);
  const label = typeof body?.label === 'string' ? body.label.trim() : '';
  if (!label) return NextResponse.json({ error: 'label is required' }, { status: 400 });

  const popUp = await prisma.popUp.findUnique({ where: { id: popUpId } });
  if (!popUp) return NextResponse.json({ error: 'Pop-up not found' }, { status: 404 });

  const maxSort = await prisma.pickupSlot.aggregate({ where: { popUpId }, _max: { sortOrder: true } });

  const created = await prisma.pickupSlot.create({
    data: { popUpId, label, sortOrder: (maxSort._max.sortOrder ?? -1) + 1 },
  });
  return NextResponse.json(created, { status: 201 });
}
