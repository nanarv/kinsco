import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: setId } = await params;
  const body = await req.json().catch(() => null);
  const menuItemId = typeof body?.menuItemId === 'string' ? body.menuItemId : '';
  const quantity = Number(body?.quantity ?? 1);

  if (!menuItemId) return NextResponse.json({ error: 'menuItemId is required' }, { status: 400 });
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return NextResponse.json({ error: 'quantity must be a positive integer' }, { status: 400 });
  }

  const [set, menuItem] = await Promise.all([
    prisma.set.findUnique({ where: { id: setId } }),
    prisma.menuItem.findUnique({ where: { id: menuItemId } }),
  ]);
  if (!set || !menuItem) return NextResponse.json({ error: 'Set or menu item not found' }, { status: 404 });

  const existing = await prisma.setItem.findUnique({
    where: { setId_menuItemId: { setId, menuItemId } },
  });
  if (existing) return NextResponse.json({ error: 'That item is already in this set' }, { status: 409 });

  const created = await prisma.setItem.create({
    data: { setId, menuItemId, quantity },
  });
  return NextResponse.json(created, { status: 201 });
}
