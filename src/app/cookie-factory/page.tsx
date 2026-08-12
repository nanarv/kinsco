import CookieBuilder from '@/components/features/builder/CookieBuilder';
import GalleryGrid from '@/components/features/gallery/GalleryGrid';

// The gallery below the builder is database-backed, and a fresh save has to show up
// on the very next render — see CookieBuilder's router.refresh() after a successful save.
export const dynamic = 'force-dynamic';

export default function CookieFactoryPage() {
  return (
    <div style={{ position: 'relative' }}>
      <CookieBuilder />
      <div id="gallery" style={{ padding: '0 44px 96px', maxWidth: 1180, margin: '0 auto' }}>
        <h2 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, textAlign: 'center', marginBottom: 40 }}>
          Cookie Showroom
        </h2>
        <GalleryGrid emptyMessage="No cookies yet — the first one could be yours." />
      </div>
    </div>
  );
}
