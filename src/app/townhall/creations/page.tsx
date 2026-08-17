import type { Metadata } from 'next';
import CreationsCatalog from '@/components/features/creations/CreationsCatalog';

export const metadata: Metadata = {
  title: 'Creations',
  description: 'Every pastry Kinsco has designed and catalogued.',
};

// Stubbed empty until the shared item catalog exists (kinsco-order#13) — this used to
// read every MenuItem row directly, but menu items now live per-event in the preorder
// app's database with no site-wide catalog to query. CreationsCatalog already renders
// an empty state gracefully.
export default function CreationsPage() {
  return (
    <div style={{ padding: '30px 0 80px', width: '100%' }}>
      <CreationsCatalog creations={[]} />
    </div>
  );
}
