import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { pruneUnusedImages } from '@/lib/preorderImages';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const data: {
    name?: string;
    description?: string;
    imagePath?: string | null;
    priceCents?: number;
    isActive?: boolean;
    sortOrder?: number;
  } = {};

  if (typeof body.name === 'string') data.name = body.name.trim();
  if (typeof body.description === 'string') data.description = body.description.trim();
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

  // `data` holds only the fields this request actually set, so the trail says what changed
  // rather than restating the whole row. Reordering (sortOrder only) is dropped: the table
  // editor fires one of those per row on every drag, and they'd bury everything else.
  const changed = Object.keys(data);
  if (changed.some((field) => field !== 'sortOrder')) {
    await recordAudit({
      action: AUDIT_ACTIONS.menuItemUpdate,
      actor: adminActor(req),
      targetType: 'MenuItem',
      targetId: id,
      summary: `Edited menu item “${updated.name}” (${changed.join(', ')})`,
      details: { changed: data },
    });
  }

  if (data.imagePath !== undefined) {
    // Best-effort cleanup — never let a blob-storage hiccup fail the save itself.
    pruneUnusedImages().catch((err) => console.error('pruneUnusedImages failed', err));
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Read before deleting: the audit summary has to name the item, and after the transaction
  // below there's nothing left to name it from.
  const existing = await prisma.menuItem.findUnique({ where: { id }, select: { name: true, priceCents: true } });

  // Past orders keep a real foreign key to the menu item, so deleting one would
  // orphan order history. Those items get deactivated instead — OrderItem already
  // snapshots the name and price, but the row itself must stay referencable.
  const orderCount = await prisma.orderItem.count({ where: { menuItemId: id } });
  if (orderCount > 0) {
    return NextResponse.json(
      { error: 'This item has past orders and can’t be deleted — uncheck Active to retire it instead.' },
      { status: 409 },
    );
  }

  // Its event/set attachments are just curation links, so clear them for the admin
  // rather than making them hunt down every event that references the item.
  await prisma.$transaction([
    prisma.popUpFeaturedItem.deleteMany({ where: { menuItemId: id } }),
    prisma.popUpOrderableItem.deleteMany({ where: { menuItemId: id } }),
    prisma.setItem.deleteMany({ where: { menuItemId: id } }),
    prisma.menuItem.delete({ where: { id } }),
  ]);

  await recordAudit({
    action: AUDIT_ACTIONS.menuItemDelete,
    actor: adminActor(req),
    targetType: 'MenuItem',
    targetId: id,
    summary: `Deleted menu item “${existing?.name ?? id}”`,
    details: { name: existing?.name, priceCents: existing?.priceCents },
  });

  pruneUnusedImages().catch((err) => console.error('pruneUnusedImages failed', err));

  return NextResponse.json({ ok: true });
}
