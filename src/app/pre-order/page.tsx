import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { CUSTOMER_SESSION_COOKIE, getCurrentCustomer, publicCustomer } from '@/lib/customerAuth';
import { toResolvedSet } from '@/lib/sets';
import PreorderForm from '@/components/features/preorder/PreorderForm';

export const dynamic = 'force-dynamic';

export default async function PreorderPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const { event } = await searchParams;

  let popUp = event
    ? await prisma.popUp.findUnique({ where: { slug: event } })
    : null;

  // Falls back to the first open event if the slug is missing/invalid/no longer
  // orderable — matches the design handoff's own componentDidMount fallback behavior.
  if (!popUp || popUp.status !== 'open') {
    popUp = await prisma.popUp.findFirst({
      where: { status: 'open' },
      orderBy: { sortOrder: 'asc' },
    });
  }

  if (!popUp) {
    return (
      <div style={{ padding: '80px 44px', maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1 }}>No pre-orders open right now</h1>
        <p style={{ fontSize: 16, lineHeight: 1.5 }}>Check the events page for what&apos;s coming up next.</p>
      </div>
    );
  }

  const cookieStore = await cookies();
  const [pickupSlots, orderableItems, featuredSets, customer] = await Promise.all([
    prisma.pickupSlot.findMany({ where: { popUpId: popUp.id }, orderBy: { sortOrder: 'asc' } }),
    // Choose Pastries is driven by this event's own orderable list — deliberately
    // separate from the Events card's featured items, which is a marketing highlight.
    prisma.popUpOrderableItem.findMany({
      where: { popUpId: popUp.id },
      include: { menuItem: true },
      orderBy: { sortOrder: 'asc' },
    }),
    // Sets are curated per-event too, via the admin's "featured sets" dropdown —
    // same pattern as featured items.
    prisma.popUpFeaturedSet.findMany({
      where: { popUpId: popUp.id },
      include: { set: { include: { items: { include: { menuItem: true } } } } },
      orderBy: { sortOrder: 'asc' },
    }),
    getCurrentCustomer(cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value),
  ]);

  const sets = featuredSets.map((fs) => toResolvedSet(fs.set));
  const displayItems = orderableItems.map((f) => f.menuItem).filter((m) => m.isActive);

  return (
    <PreorderForm
      initialCustomer={customer ? publicCustomer(customer) : null}
      popUp={{
        slug: popUp.slug,
        name: popUp.name,
        eventDate: popUp.eventDate,
        eventTime: popUp.eventTime,
        location: popUp.location,
        preorderIntro: popUp.preorderIntro,
        pickupNote: popUp.pickupNote,
        hostLabel: popUp.hostLabel,
        hostNote: popUp.hostNote,
      }}
      slots={pickupSlots.map((s) => ({ id: s.id, label: s.label }))}
      items={displayItems.map((m) => ({
        id: m.id,
        name: m.name,
        description: m.description,
        priceCents: m.priceCents,
        imagePath: m.imagePath,
      }))}
      sets={sets}
    />
  );
}
