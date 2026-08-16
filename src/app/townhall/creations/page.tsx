import type { Metadata } from 'next';
import CreationsCatalog from '@/components/features/creations/CreationsCatalog';
import { listProductCreations } from '@/lib/menuCatalog';

export const metadata: Metadata = {
  title: 'Creations',
  description: 'Every pastry Kinsco has designed and catalogued.',
};

// Reads the same MenuItem rows the admin edits, so a new pastry or a reworded
// description shows up here on the next visit rather than at the next deploy.
export const dynamic = 'force-dynamic';

export default async function CreationsPage() {
  const creations = await listProductCreations();

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '30px 0 80px', width: '100%' }}>
      {/* The header and the grid live in one client component because the Cookies | Buns
          words in the header decide what the grid renders. */}
      <CreationsCatalog creations={creations} />
    </div>
  );
}
