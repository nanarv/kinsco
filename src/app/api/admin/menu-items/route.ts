import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MenuItemType } from '@/lib/generated/prisma/enums';

const MENU_ITEM_TYPES = new Set(Object.values(MenuItemType));

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const type = typeof body?.type === 'string' ? body.type : '';
  const imagePath = typeof body?.imagePath === 'string' ? body.imagePath.trim() || null : null;
  const priceCents = Number(body?.priceCents);

  if (!name || !MENU_ITEM_TYPES.has(type as MenuItemType) || !Number.isInteger(priceCents) || priceCents <= 0) {
    return NextResponse.json({ error: 'name, a valid type, and a positive integer priceCents are required' }, { status: 400 });
  }

  const created = await prisma.menuItem.create({
    data: { name, description, type: type as MenuItemType, imagePath, priceCents },
  });
  return NextResponse.json(created, { status: 201 });
}
