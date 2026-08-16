import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { pruneUnusedImages } from '@/lib/preorderImages';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const imagePath = typeof body?.imagePath === 'string' ? body.imagePath.trim() || null : null;
  const priceCents = Number(body?.priceCents);

  if (!name || !Number.isInteger(priceCents) || priceCents <= 0) {
    return NextResponse.json({ error: 'name and a positive integer priceCents are required' }, { status: 400 });
  }

  const created = await prisma.menuItem.create({
    data: { name, description, imagePath, priceCents },
  });

  await recordAudit({
    action: AUDIT_ACTIONS.menuItemCreate,
    actor: adminActor(req),
    targetType: 'MenuItem',
    targetId: created.id,
    summary: `Added menu item “${created.name}” at $${(created.priceCents / 100).toFixed(2)}`,
    details: { name: created.name, priceCents: created.priceCents, imagePath: created.imagePath },
  });

  // Best-effort cleanup — never let a blob-storage hiccup fail the save itself.
  pruneUnusedImages().catch((err) => console.error('pruneUnusedImages failed', err));

  return NextResponse.json(created, { status: 201 });
}
