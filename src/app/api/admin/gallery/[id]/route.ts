import { NextRequest, NextResponse } from 'next/server';
import { del } from '@vercel/blob';
import { prisma } from '@/lib/prisma';

/**
 * Moderation for the gallery. Creating a cookie is open to anyone (that's the point of
 * the Cookie Factory), so this is the counterweight — it sits under /api/admin so the
 * proxy's session check applies, and it's the only way an entry can be removed.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const cookie = await prisma.galleryCookie.findUnique({ where: { id }, select: { imageUrl: true } });
  if (!cookie) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.galleryCookie.delete({ where: { id } });

  // Nothing else references a gallery blob, so it goes with the row. Best-effort: a
  // blob-storage hiccup shouldn't leave the entry visible after the admin removed it.
  del(cookie.imageUrl).catch((err) => console.error('gallery blob delete failed', err));

  return NextResponse.json({ ok: true });
}
