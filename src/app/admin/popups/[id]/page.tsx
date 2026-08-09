import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RED } from '@/lib/theme';
import PopUpForm from '@/components/features/admin/PopUpForm';
import FeaturedItemsManager from '@/components/features/admin/FeaturedItemsManager';
import PickupSlotsManager from '@/components/features/admin/PickupSlotsManager';

export const dynamic = 'force-dynamic';

export default async function EditPopUpPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [popUp, allMenuItems] = await Promise.all([
    prisma.popUp.findUnique({
      where: { id },
      include: {
        featuredItems: { include: { menuItem: true }, orderBy: { sortOrder: 'asc' } },
        pickupSlots: { orderBy: { sortOrder: 'asc' } },
      },
    }),
    prisma.menuItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
  ]);

  if (!popUp) notFound();

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>{popUp.name}</h1>
        <Link href={`/admin/popups/${popUp.id}/orders`} style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.2 }}>
          VIEW ORDERS →
        </Link>
      </div>

      <section>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 20px' }}>Details</h2>
        <PopUpForm popUp={popUp} />
      </section>

      <section style={{ borderTop: `2px solid ${RED}`, paddingTop: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 20px' }}>Featured items (shown on the Events card)</h2>
        <FeaturedItemsManager
          popUpId={popUp.id}
          featuredItems={popUp.featuredItems.map((f) => ({ id: f.id, note: f.note, menuItem: f.menuItem }))}
          allMenuItems={allMenuItems.map((m) => ({ id: m.id, name: m.name }))}
        />
      </section>

      <section style={{ borderTop: `2px solid ${RED}`, paddingTop: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 20px' }}>Pickup slots</h2>
        <PickupSlotsManager popUpId={popUp.id} slots={popUp.pickupSlots} />
      </section>
    </div>
  );
}
