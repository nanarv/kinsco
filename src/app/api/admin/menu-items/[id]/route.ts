import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MenuItemType } from '@/lib/generated/prisma/enums';

const MENU_ITEM_TYPES = new Set(Object.values(MenuItemType));

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const data: {
    name?: string;
    description?: string;
    type?: MenuItemType;
    imagePath?: string | null;
    priceCents?: number;
    isActive?: boolean;
    sortOrder?: number;
  } = {};

  if (typeof body.name === 'string') data.name = body.name.trim();
  if (typeof body.description === 'string') data.description = body.description.trim();
  if (typeof body.type === 'string') {
    if (!MENU_ITEM_TYPES.has(body.type as MenuItemType)) {
      return NextResponse.json({ error: 'type must be Bun or Cookie' }, { status: 400 });
    }
    data.type = body.type as MenuItemType;
  }
  if (typeof body.imagePath === 'string') data.imagePath = body.imagePath.trim() || null;
  if (body.priceCents !== undefined) {
    const priceCents = Number(body.priceCents);
    if (!Number.isInteger(priceCents) || priceCents <= 0) {
      return NextResponse.json({ error: 'priceCents must be a positive integer' }, { status: 400 });
    }
    data.priceCents = priceCents;
  }
  if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);

  const updated = await prisma.menuItem.update({ where: { id }, data });
  return NextResponse.json(updated);
}
