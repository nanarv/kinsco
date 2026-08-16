import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

interface ItemInput {
  menuItemId: string;
  quantity: number;
}

/**
 * Replaces a set's contents wholesale.
 *
 * The editor keeps a set's items in local draft state so they can be arranged before
 * the set exists, then saves everything in one pass — so it sends the final list
 * rather than a stream of add/remove calls. Nothing outside the UI references a
 * SetItem id, so recreating the rows is safe.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: setId } = await params;
  const body = await req.json().catch(() => null);

  if (!Array.isArray(body?.items)) {
    return NextResponse.json({ error: 'items must be an array' }, { status: 400 });
  }

  const items: ItemInput[] = [];
  for (const raw of body.items) {
    const menuItemId = typeof raw?.menuItemId === 'string' ? raw.menuItemId : '';
    const quantity = Number(raw?.quantity ?? 1);
    if (!menuItemId) return NextResponse.json({ error: 'Each item needs a menuItemId' }, { status: 400 });
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Each quantity must be a positive integer' }, { status: 400 });
    }
    items.push({ menuItemId, quantity });
  }

  const uniqueIds = new Set(items.map((i) => i.menuItemId));
  if (uniqueIds.size !== items.length) {
    return NextResponse.json({ error: 'An item can only appear once in a set' }, { status: 400 });
  }

  const [set, menuItemCount] = await Promise.all([
    prisma.set.findUnique({ where: { id: setId } }),
    prisma.menuItem.count({ where: { id: { in: [...uniqueIds] } } }),
  ]);
  if (!set) return NextResponse.json({ error: 'Set not found' }, { status: 404 });
  if (menuItemCount !== uniqueIds.size) {
    return NextResponse.json({ error: 'One or more items no longer exist' }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.setItem.deleteMany({ where: { setId } }),
    prisma.setItem.createMany({ data: items.map((i) => ({ setId, ...i })) }),
  ]);

  // The whole list is sent on every save, so the trail records the resulting contents
  // rather than a diff nobody sent.
  await recordAudit({
    action: AUDIT_ACTIONS.setItemsChange,
    actor: adminActor(req),
    targetType: 'Set',
    targetId: setId,
    summary: `Set “${set.name}” now contains ${items.length} item${items.length === 1 ? '' : 's'}`,
    // Mapped to plain objects rather than passing `items` straight through: Prisma's JSON
    // input type won't accept an interface-typed array.
    details: { items: items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })) },
  });

  return NextResponse.json({ ok: true });
}
