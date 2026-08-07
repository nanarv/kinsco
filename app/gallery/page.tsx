import Link from 'next/link';
import { RED } from '@/lib/theme';
import GalleryGrid from '@/components/gallery/GalleryGrid';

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
        <h1 style={{ fontSize: 40, fontWeight: 700, margin: 0, letterSpacing: -1 }}>My Cookies</h1>
        <Link
          href="/#build"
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
      <p style={{ marginTop: -32, marginBottom: 40, fontSize: 15, opacity: 0.75, maxWidth: 560 }}>
        Cookies you&apos;ve saved are stored right on this device/browser &mdash; they aren&apos;t shared publicly or
        synced anywhere else.
      </p>
      <GalleryGrid />
    </div>
  );
}
