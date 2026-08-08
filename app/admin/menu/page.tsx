import { prisma } from '@/lib/prisma';
import { RED } from '@/lib/theme';
import MenuItemForm from '@/components/admin/MenuItemForm';

export const dynamic = 'force-dynamic';

export default async function AdminMenuPage() {
  const items = await prisma.menuItem.findMany({ orderBy: { sortOrder: 'asc' } });

  return (
    <div style={{ padding: '44px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.5 }}>Menu items</h1>
      <p style={{ fontSize: 14, opacity: 0.7, margin: '0 0 32px' }}>
        Global catalog — shared across every pop-up. Deactivate an item instead of deleting it if it&apos;s ever been
        ordered.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 40 }}>
        {items.map((item) => (
          <div key={item.id} style={{ borderBottom: `1px solid ${RED}`, paddingBottom: 14 }}>
            <MenuItemForm item={item} />
          </div>
        ))}
      </div>

      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>Add a new item</h2>
        <MenuItemForm />
      </div>
    </div>
  );
}
