import { NextRequest, NextResponse } from 'next/server';
import { del } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

/**
 * Moderation for the gallery. Creating a cookie is open to anyone (that's the point of
 * the Cookie Factory), so this is the counterweight — it sits under /api/admin so the
 * proxy's session check applies, and it's the only way an entry can be removed.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const cookie = await prisma.galleryCookie.findUnique({
    where: { id },
    select: { imageUrl: true, cookieName: true, creatorName: true },
  });
  if (!cookie) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.galleryCookie.delete({ where: { id } });

  // Nothing else references a gallery blob, so it goes with the row. Best-effort: a
  // blob-storage hiccup shouldn't leave the entry visible after the admin removed it.
  await recordAudit({
    action: AUDIT_ACTIONS.galleryCookieDelete,
    actor: adminActor(req),
    targetType: 'GalleryCookie',
    targetId: id,
    summary: `Removed gallery cookie “${cookie.cookieName}” by ${cookie.creatorName}`,
  });

  del(cookie.imageUrl).catch((err) => console.error('gallery blob delete failed', err));

  return NextResponse.json({ ok: true });
}
