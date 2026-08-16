import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';

const VALID_STATUSES = ['draft', 'opening_soon', 'open', 'closed', 'walkup', 'past'];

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
  const infoNote = typeof body?.infoNote === 'string' ? body.infoNote.trim() : '';
  const preorderOpensOn = typeof body?.preorderOpensOn === 'string' ? body.preorderOpensOn.trim() : '';
  const eventStartDate = typeof body?.eventStartDate === 'string' && body.eventStartDate ? new Date(body.eventStartDate) : null;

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
      infoNote,
      preorderOpensOn,
      eventStartDate,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  await recordAudit({
    action: AUDIT_ACTIONS.popUpCreate,
    actor: adminActor(req),
    targetType: 'PopUp',
    targetId: created.id,
    summary: `Created event “${created.name}” (${created.status})`,
    details: { slug: created.slug, status: created.status, eventDate: created.eventDate },
  });

  return NextResponse.json(created, { status: 201 });
}
