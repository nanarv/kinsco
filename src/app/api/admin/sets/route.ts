import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const priceCents = body?.priceCents === undefined ? 0 : Number(body.priceCents);

  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    return NextResponse.json({ error: 'priceCents must be a non-negative integer' }, { status: 400 });
  }

  const maxSort = await prisma.set.aggregate({ _max: { sortOrder: true } });

  const created = await prisma.set.create({
    data: { name, priceCents, sortOrder: (maxSort._max.sortOrder ?? -1) + 1 },
  });
  await recordAudit({
    action: AUDIT_ACTIONS.setCreate,
    actor: adminActor(req),
    targetType: 'Set',
    targetId: created.id,
    summary: `Created set “${created.name}” at $${(created.priceCents / 100).toFixed(2)}`,
  });

  return NextResponse.json(created, { status: 201 });
}
