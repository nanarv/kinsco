import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const data: {
    name?: string;
    description?: string;
    imagePath?: string;
    priceCents?: number;
    isActive?: boolean;
    sortOrder?: number;
  } = {};

  if (typeof body.name === 'string') data.name = body.name.trim();
  if (typeof body.description === 'string') data.description = body.description.trim();
  if (typeof body.imagePath === 'string') data.imagePath = body.imagePath.trim();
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
