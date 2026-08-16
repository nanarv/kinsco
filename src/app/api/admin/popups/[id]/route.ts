import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { pruneUnusedImages } from '@/lib/preorderImages';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

const VALID_STATUSES = ['draft', 'opening_soon', 'open', 'closed', 'walkup', 'past'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const data: Record<string, string | number | Date | null> = {};
  const stringFields = [
    'name',
    'description',
    'eventDate',
    'eventTime',
    'location',
    'status',
    'infoNote',
    'preorderOpensOn',
    'preorderIntro',
  ] as const;
  for (const field of stringFields) {
    if (typeof body[field] === 'string') data[field] = body[field].trim();
  }
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);
  if (body.eventStartDate !== undefined) {
    // "" clears the date (event reverts to reminder-less); a set date re-arms the
    // reminder by clearing any previous send stamp.
    data.eventStartDate = body.eventStartDate ? new Date(body.eventStartDate) : null;
    data.reminderSentAt = null;
  }

  const updated = await prisma.popUp.update({ where: { id }, data });

  // Same reasoning as the menu editor: a bare reorder is noise, everything else changes what
  // customers see and is worth a line in the trail. A status move is called out by name
  // because it's the one edit that opens or closes ordering.
  const changed = Object.keys(data);
  if (changed.some((field) => field !== 'sortOrder')) {
    await recordAudit({
      action: AUDIT_ACTIONS.popUpUpdate,
      actor: adminActor(req),
      targetType: 'PopUp',
      targetId: id,
      summary:
        typeof data.status === 'string'
          ? `Set event “${updated.name}” to ${data.status}`
          : `Edited event “${updated.name}” (${changed.join(', ')})`,
      details: { changed: data },
    });
  }

  if (data.preorderIntro !== undefined) {
    // Best-effort cleanup — never let a blob-storage hiccup fail the save itself.
    pruneUnusedImages().catch((err) => console.error('pruneUnusedImages failed', err));
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Named before it's gone, for the same reason as the menu item route.
  const existing = await prisma.popUp.findUnique({ where: { id }, select: { name: true, slug: true } });
  try {
    await prisma.popUp.delete({ where: { id } });
    await recordAudit({
      action: AUDIT_ACTIONS.popUpDelete,
      actor: adminActor(req),
      targetType: 'PopUp',
      targetId: id,
      summary: `Deleted event “${existing?.name ?? id}”`,
      details: { name: existing?.name, slug: existing?.slug },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const isForeignKeyConflict = typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2003';
    if (isForeignKeyConflict) {
      return NextResponse.json({ error: 'This event has existing orders and can’t be deleted — mark it "past" instead.' }, { status: 409 });
    }
    throw err;
  }
}
