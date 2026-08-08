import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { CUSTOMER_SESSION_COOKIE, getCurrentCustomer, publicCustomer } from '@/lib/customerAuth';
import PreorderForm from '@/components/preorder/PreorderForm';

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

  // Falls back to the first open/few event if the slug is missing/invalid/no longer
  // orderable — matches the design handoff's own componentDidMount fallback behavior.
  if (!popUp || (popUp.status !== 'open' && popUp.status !== 'few')) {
    popUp = await prisma.popUp.findFirst({
      where: { status: { in: ['open', 'few'] } },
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
  const [pickupSlots, menuItems, customer] = await Promise.all([
    prisma.pickupSlot.findMany({ where: { popUpId: popUp.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.menuItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    getCurrentCustomer(cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value),
  ]);

  return (
    <PreorderForm
      initialCustomer={customer ? publicCustomer(customer) : null}
      popUp={{
        slug: popUp.slug,
        name: popUp.name,
        eventDate: popUp.eventDate,
        eventTime: popUp.eventTime,
        location: popUp.location,
      }}
      slots={pickupSlots.map((s) => ({ id: s.id, label: s.label }))}
      items={menuItems.map((m) => ({
        id: m.id,
        name: m.name,
        description: m.description,
        priceCents: m.priceCents,
        imagePath: m.imagePath,
      }))}
    />
  );
}
