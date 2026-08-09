import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const VALID_STATUSES = ['draft', 'open', 'few', 'walkup', 'soldout', 'past'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const data: Record<string, string | number> = {};
  const stringFields = [
    'name',
    'description',
    'eventDate',
    'eventTime',
    'location',
    'status',
    'pickupNote',
    'hostLabel',
    'hostNote',
    'capacityNote',
  ] as const;
  for (const field of stringFields) {
    if (typeof body[field] === 'string') data[field] = body[field].trim();
  }
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);

  const updated = await prisma.popUp.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.popUp.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const isForeignKeyConflict = typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2003';
    if (isForeignKeyConflict) {
      return NextResponse.json({ error: 'This event has existing orders and can’t be deleted — mark it "past" instead.' }, { status: 409 });
    }
    throw err;
  }
}
