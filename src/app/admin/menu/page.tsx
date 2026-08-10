import { prisma } from '@/lib/prisma';
import MenuTableEditor, { type MenuItemRecord } from '@/components/features/admin/MenuTableEditor';
import SetsTableEditor, { type SetRecord } from '@/components/features/admin/SetsTableEditor';

export const dynamic = 'force-dynamic';

export default async function AdminMenuPage() {
  const [items, sets] = await Promise.all([
    prisma.menuItem.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.set.findMany({ orderBy: { sortOrder: 'asc' }, include: { items: { include: { menuItem: true } } } }),
  ]);

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 20px', letterSpacing: -0.5 }}>Menu</h1>

      <MenuTableEditor items={items as MenuItemRecord[]} />

      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '44px 0 20px', letterSpacing: -0.5 }}>Sets</h1>
      <SetsTableEditor sets={sets as SetRecord[]} allMenuItems={items.filter((i) => i.isActive).map((i) => ({ id: i.id, name: i.name }))} />
    </div>
  );
}
