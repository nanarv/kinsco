import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createCookieSchema } from '@/lib/validation';
import { serializeCookie } from '@/lib/cookies';

const PAGE_SIZE_DEFAULT = 20;
const PAGE_SIZE_MAX = 50;

export async function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get('cursor');
  const limitParam = Number(req.nextUrl.searchParams.get('limit'));
  const limit = Math.min(limitParam > 0 ? limitParam : PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX);

  const items = await prisma.cookieSubmission.findMany({
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;

  return NextResponse.json({
    items: page.map(serializeCookie),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = createCookieSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
  }

  // Honeypot: a real visitor never fills this hidden field in.
  if (parsed.data.website) {
    return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
  }

  const { cookieName, creatorName, baseId, mixinIds, toppingId, imageDataUrl } = parsed.data;

  const created = await prisma.cookieSubmission.create({
    data: {
      cookieName,
      creatorName,
      baseId,
      mixinIds,
      toppingId,
      imageBase64: imageDataUrl,
    },
  });

  return NextResponse.json(serializeCookie(created), { status: 201 });
}
