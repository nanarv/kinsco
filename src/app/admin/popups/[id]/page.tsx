import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import EventCardEditor from '@/components/features/admin/EventCardEditor';
import PreorderCardEditor from '@/components/features/admin/PreorderCardEditor';
import { toResolvedSet } from '@/lib/sets';

export const dynamic = 'force-dynamic';

export default async function EditPopUpPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [popUp, allMenuItems, allSets] = await Promise.all([
    prisma.popUp.findUnique({
      where: { id },
      include: {
        featuredItems: { include: { menuItem: true }, orderBy: { sortOrder: 'asc' } },
        orderableItems: { include: { menuItem: true }, orderBy: { sortOrder: 'asc' } },
        featuredSets: {
          include: { set: { include: { items: { include: { menuItem: true } } } } },
          orderBy: { sortOrder: 'asc' },
        },
        pickupSlots: { orderBy: { sortOrder: 'asc' } },
      },
    }),
    prisma.menuItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.set.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);

  if (!popUp) notFound();

  const resolvedSets = popUp.featuredSets.map((f) => toResolvedSet(f.set));

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>{popUp.name}</h1>
        <Link href={`/admin/popups/${popUp.id}/orders`} style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.2 }}>
          VIEW ORDERS →
        </Link>
      </div>

      <section>
        <EventCardEditor
          popUp={popUp}
          featuredItems={popUp.featuredItems.map((f) => ({ id: f.id, note: f.note, menuItem: f.menuItem }))}
          allMenuItems={allMenuItems.map((m) => ({ id: m.id, name: m.name }))}
        />
      </section>

      <section>
        <h2 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 20px', letterSpacing: -0.5 }}>Pre-order page</h2>
        <PreorderCardEditor
          popUp={{ id: popUp.id, preorderIntro: popUp.preorderIntro }}
          orderableItems={popUp.orderableItems.map((o) => ({ id: o.id, menuItem: o.menuItem }))}
          allMenuItems={allMenuItems.map((m) => ({ id: m.id, name: m.name }))}
          pickupSlots={popUp.pickupSlots.map((s) => ({ id: s.id, label: s.label }))}
          featuredSets={popUp.featuredSets.map((f) => ({ id: f.id, set: { id: f.set.id, name: f.set.name } }))}
          resolvedSets={resolvedSets}
          allSets={allSets.map((s) => ({ id: s.id, name: s.name }))}
        />
      </section>
    </div>
  );
}
