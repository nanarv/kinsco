/**
 * Archived copy of the original homepage (mascot hero + builder + gallery),
 * kept reachable at /archive/home after `/` became the door entrance.
 */
import Hero from '@/components/features/home/Hero';
import CookieBuilder from '@/components/features/builder/CookieBuilder';
import GalleryGrid from '@/components/features/gallery/GalleryGrid';

export default function ArchivedHome() {
  return (
    <div style={{ position: 'relative' }}>
      <Hero />
      <CookieBuilder />
      <div style={{ padding: '0 44px 96px', maxWidth: 1180, margin: '0 auto' }}>
        <h2 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, textAlign: 'center', marginBottom: 40 }}>
          Cookie Gallery
        </h2>
        <GalleryGrid />
      </div>
    </div>
  );
}
