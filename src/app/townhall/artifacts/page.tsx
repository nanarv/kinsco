import type { Metadata } from 'next';
import ArtifactCard from '@/components/features/artifacts/ArtifactCard';
import { listProductArtifacts } from '@/lib/menuCatalog';

export const metadata: Metadata = {
  title: 'Artifacts',
  description: 'Every pastry Kinsco has designed and catalogued.',
};

// Reads the same MenuItem rows the admin edits, so a new pastry or a reworded
// description shows up here on the next visit rather than at the next deploy.
export const dynamic = 'force-dynamic';

export default async function ArtifactsPage() {
  const artifacts = await listProductArtifacts();
  // listProductArtifacts() already sinks the un-photographed items to the end; this is where
  // that run begins, so the grid can break to a fresh row there instead of parking the first
  // couple of bare labels in the leftover cells of a row of photos.
  const firstUnphotographed = artifacts.findIndex((a) => !a.imagePath);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '30px 0 80px', width: '100%' }}>
      <header style={{ maxWidth: 576, marginBottom: 36 }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: 0 }}>Artifacts</h1>
        <p style={{ fontSize: 17, lineHeight: 1.35, margin: '14px 0 0' }}>
          Every pastry Kinsco has designed and catalogued.
        </p>
      </header>

      {artifacts.length === 0 ? (
        <p style={{ fontSize: 16, opacity: 0.7 }}>Nothing catalogued yet.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            // 240px against the container's 1180 max lands on exactly four columns at any
            // desktop width, and two on a tablet. The photos stay well under the hero-shot
            // size they'd take at three columns, with enough gap that the grid can breathe.
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            columnGap: 48,
            rowGap: 52,
            alignItems: 'start',
          }}
        >
          {artifacts.map((artifact, i) => (
            <ArtifactCard
              key={artifact.id}
              artifact={artifact}
              index={i}
              startsRow={i > 0 && i === firstUnphotographed}
            />
          ))}
        </div>
      )}
    </div>
  );
}
