import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const data: { name?: string; priceCents?: number; sortOrder?: number } = {};
  if (typeof body.name === 'string') {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: 'name cannot be empty' }, { status: 400 });
    data.name = name;
  }
  if (body.priceCents !== undefined) {
    const priceCents = Number(body.priceCents);
    if (!Number.isInteger(priceCents) || priceCents < 0) {
      return NextResponse.json({ error: 'priceCents must be a non-negative integer' }, { status: 400 });
    }
    data.priceCents = priceCents;
  }
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);

  const updated = await prisma.set.update({ where: { id }, data });

  const changed = Object.keys(data);
  if (changed.some((field) => field !== 'sortOrder')) {
    await recordAudit({
      action: AUDIT_ACTIONS.setUpdate,
      actor: adminActor(req),
      targetType: 'Set',
      targetId: id,
      summary: `Edited set “${updated.name}” (${changed.join(', ')})`,
      details: { changed: data },
    });
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const existing = await prisma.set.findUnique({ where: { id }, select: { name: true } });
  // SetItem and PopUpFeaturedSet both cascade on Set deletion (see schema) — deleting
  // a set cleanly removes its components and any event's reference to it.
  await prisma.set.delete({ where: { id } });

  await recordAudit({
    action: AUDIT_ACTIONS.setDelete,
    actor: adminActor(req),
    targetType: 'Set',
    targetId: id,
    summary: `Deleted set “${existing?.name ?? id}”`,
  });

  return NextResponse.json({ ok: true });
}
