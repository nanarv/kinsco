import Link from 'next/link';
import { RED } from '@/lib/theme';
import GalleryGrid from '@/components/features/gallery/GalleryGrid';

export default function GalleryPage() {
  return (
    <div style={{ padding: '56px 44px 96px', maxWidth: 1180, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 48,
        }}
      >
        <h1 style={{ fontSize: 40, fontWeight: 700, margin: 0, letterSpacing: -1 }}>Cookie Gallery</h1>
        <Link
          href="/cookie-factory"
          style={{
            border: `3px solid ${RED}`,
            borderRadius: 100,
            padding: '10px 24px',
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          Build your own &rarr;
        </Link>
      </div>
      <GalleryGrid />
    </div>
  );
}
