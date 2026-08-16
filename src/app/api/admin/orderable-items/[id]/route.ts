import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Read through to the names before the link goes, so the trail says which item left
  // which event rather than quoting two opaque ids.
  const link = await prisma.popUpOrderableItem.findUnique({
    where: { id },
    include: { popUp: { select: { id: true, name: true } }, menuItem: { select: { name: true } } },
  });
  // Safe to hard-delete: OrderItem snapshots name/price at purchase time, so removing
  // an item from a future event never touches historical orders.
  await prisma.popUpOrderableItem.delete({ where: { id } });

  if (link) {
    await recordAudit({
      action: AUDIT_ACTIONS.popUpItemsChange,
      actor: adminActor(req),
      targetType: 'PopUp',
      targetId: link.popUp.id,
      summary: `Removed orderable item “${link.menuItem.name}” from “${link.popUp.name}”`,
      details: { linkId: id },
    });
  }

  return NextResponse.json({ ok: true });
}
