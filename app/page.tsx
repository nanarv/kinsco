import Hero from '@/components/home/Hero';
import CookieBuilder from '@/components/builder/CookieBuilder';
import GalleryGrid from '@/components/gallery/GalleryGrid';

export default function Home() {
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
