import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const VALID_STATUSES = ['draft', 'open', 'few', 'walkup', 'soldout', 'past'];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const eventDate = typeof body?.eventDate === 'string' ? body.eventDate.trim() : '';
  const eventTime = typeof body?.eventTime === 'string' ? body.eventTime.trim() : '';
  const location = typeof body?.location === 'string' ? body.location.trim() : '';
  const status = VALID_STATUSES.includes(body?.status) ? body.status : 'draft';
  const pickupNote = typeof body?.pickupNote === 'string' ? body.pickupNote.trim() : '';
  const hostLabel = typeof body?.hostLabel === 'string' ? body.hostLabel.trim() : '';
  const hostNote = typeof body?.hostNote === 'string' ? body.hostNote.trim() : '';
  const capacityNote = typeof body?.capacityNote === 'string' ? body.capacityNote.trim() : '';

  if (!name || !eventDate || !eventTime || !location) {
    return NextResponse.json({ error: 'name, eventDate, eventTime, and location are required' }, { status: 400 });
  }

  const baseSlug = slugify(name) || 'popup';
  let slug = baseSlug;
  let n = 1;
  while (await prisma.popUp.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const maxSort = await prisma.popUp.aggregate({ _max: { sortOrder: true } });

  const created = await prisma.popUp.create({
    data: {
      slug,
      name,
      description,
      eventDate,
      eventTime,
      location,
      status,
      pickupNote,
      hostLabel,
      hostNote,
      capacityNote,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
