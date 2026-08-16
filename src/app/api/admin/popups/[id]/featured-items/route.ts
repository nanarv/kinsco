import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: popUpId } = await params;
  const body = await req.json().catch(() => null);
  const menuItemId = typeof body?.menuItemId === 'string' ? body.menuItemId : '';
  const note = typeof body?.note === 'string' ? body.note.trim() : '';

  if (!menuItemId) return NextResponse.json({ error: 'menuItemId is required' }, { status: 400 });

  const [popUp, menuItem] = await Promise.all([
    prisma.popUp.findUnique({ where: { id: popUpId } }),
    prisma.menuItem.findUnique({ where: { id: menuItemId } }),
  ]);
  if (!popUp || !menuItem) return NextResponse.json({ error: 'Pop-up or menu item not found' }, { status: 404 });

  const existing = await prisma.popUpFeaturedItem.findUnique({
    where: { popUpId_menuItemId: { popUpId, menuItemId } },
  });
  if (existing) return NextResponse.json({ error: 'That item is already featured on this pop-up' }, { status: 409 });

  const maxSort = await prisma.popUpFeaturedItem.aggregate({ where: { popUpId }, _max: { sortOrder: true } });

  const created = await prisma.popUpFeaturedItem.create({
    data: { popUpId, menuItemId, note, sortOrder: (maxSort._max.sortOrder ?? -1) + 1 },
  });
  await recordAudit({
    action: AUDIT_ACTIONS.popUpItemsChange,
    actor: adminActor(req),
    targetType: 'PopUp',
    targetId: popUpId,
    summary: `Added ${menuItem.name} to “${popUp.name}” as a featured item`,
    details: { menuItemId, note, linkId: created.id },
  });

  return NextResponse.json(created, { status: 201 });
}
