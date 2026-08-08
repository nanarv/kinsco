import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const imagePath = typeof body?.imagePath === 'string' ? body.imagePath.trim() : '';
  const priceCents = Number(body?.priceCents);

  if (!name || !imagePath || !Number.isInteger(priceCents) || priceCents <= 0) {
    return NextResponse.json({ error: 'name, imagePath, and a positive integer priceCents are required' }, { status: 400 });
  }

  const created = await prisma.menuItem.create({
    data: { name, description, imagePath, priceCents },
  });
  return NextResponse.json(created, { status: 201 });
}
