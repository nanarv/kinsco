import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * The events that currently take pre-orders, for the top nav's Events dropdown.
 *
 * The dropdown fetches this when it first opens rather than the layout reading it on every
 * render. A query in the root layout would apply to every page in the site: the ones that
 * render dynamically would pay for it on each request, and the ones that don't (`/town`,
 * `/townhall`) would bake the list in at build time and keep showing it after an event
 * opened or closed. Fetching on open leaves every page rendering exactly as it does now,
 * and the list is read fresh each time somebody looks at it.
 *
 * `status: 'open'` is the same condition the pre-order page enforces server-side — see PO-1
 * in docs/REQUIREMENTS.md — so the dropdown can't offer a link the next page rejects.
 */
export async function GET() {
  const events = await prisma.popUp.findMany({
    where: { status: 'open' },
    orderBy: { sortOrder: 'asc' },
    select: { slug: true, name: true, eventDate: true, location: true },
  });

  return NextResponse.json({ events }, { headers: { 'cache-control': 'no-store' } });
}
