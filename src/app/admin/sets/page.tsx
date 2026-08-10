import { prisma } from '@/lib/prisma';
import SetManager from '@/components/features/admin/SetManager';
import NewSetForm from '@/components/features/admin/NewSetForm';

export const dynamic = 'force-dynamic';

export default async function AdminSetsPage() {
  const [sets, menuItems] = await Promise.all([
    prisma.set.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { items: { include: { menuItem: true } } },
    }),
    prisma.menuItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
  ]);

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.5 }}>Sets</h1>
      <p style={{ fontSize: 14, opacity: 0.7, margin: '0 0 20px' }}>
        Bundle deals (e.g. &quot;Kinsco Best Sellers&quot;). Created here once, then attach to specific events from
        each event&apos;s edit page.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28 }}>
        {sets.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>No sets yet.</div>}
        {sets.map((set) => (
          <SetManager
            key={set.id}
            set={set}
            allMenuItems={menuItems.map((m) => ({ id: m.id, name: m.name, priceCents: m.priceCents }))}
          />
        ))}
      </div>

      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>Create a new set</h2>
        <NewSetForm />
      </div>
    </div>
  );
}
