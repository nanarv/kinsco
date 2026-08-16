import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: popUpId } = await params;
  const body = await req.json().catch(() => null);
  const setId = typeof body?.setId === 'string' ? body.setId : '';

  if (!setId) return NextResponse.json({ error: 'setId is required' }, { status: 400 });

  const [popUp, set] = await Promise.all([
    prisma.popUp.findUnique({ where: { id: popUpId } }),
    prisma.set.findUnique({ where: { id: setId } }),
  ]);
  if (!popUp || !set) return NextResponse.json({ error: 'Pop-up or set not found' }, { status: 404 });

  const existing = await prisma.popUpFeaturedSet.findUnique({
    where: { popUpId_setId: { popUpId, setId } },
  });
  if (existing) return NextResponse.json({ error: 'That set is already featured on this pop-up' }, { status: 409 });

  const maxSort = await prisma.popUpFeaturedSet.aggregate({ where: { popUpId }, _max: { sortOrder: true } });

  const created = await prisma.popUpFeaturedSet.create({
    data: { popUpId, setId, sortOrder: (maxSort._max.sortOrder ?? -1) + 1 },
  });
  await recordAudit({
    action: AUDIT_ACTIONS.popUpItemsChange,
    actor: adminActor(req),
    targetType: 'PopUp',
    targetId: popUpId,
    summary: `Added ${set.name} to “${popUp.name}” as a featured set`,
    details: { setId, linkId: created.id },
  });

  return NextResponse.json(created, { status: 201 });
}
