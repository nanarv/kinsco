import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';

  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });

  const maxSort = await prisma.set.aggregate({ _max: { sortOrder: true } });

  const created = await prisma.set.create({
    data: { name, sortOrder: (maxSort._max.sortOrder ?? -1) + 1 },
  });
  return NextResponse.json(created, { status: 201 });
}
