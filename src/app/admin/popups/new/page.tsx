import { prisma } from '@/lib/prisma';
import EventCardEditor from '@/components/features/admin/EventCardEditor';

export const dynamic = 'force-dynamic';

export default async function NewPopUpPage() {
  const allMenuItems = await prisma.menuItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 20px', letterSpacing: -0.5 }}>New event</h1>
      <EventCardEditor featuredItems={[]} allMenuItems={allMenuItems.map((m) => ({ id: m.id, name: m.name }))} />
    </div>
  );
}
