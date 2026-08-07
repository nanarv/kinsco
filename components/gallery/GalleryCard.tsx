import { RED } from '@/lib/theme';
import type { SavedCookie } from '@/lib/types';

export default function GalleryCard({ cookie, onRemove }: { cookie: SavedCookie; onRemove: () => void }) {
  return (
    <div
      style={{
        border: `3px solid ${RED}`,
        borderRadius: 24,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ aspectRatio: '1 / 1', background: 'rgba(0,0,0,0.03)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cookie.imageDataUrl}
          alt={cookie.cookieName}
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
        />
      </div>
      <div style={{ padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{cookie.cookieName}</div>
          <div style={{ fontSize: 14, marginTop: 4, opacity: 0.75 }}>by {cookie.creatorName}</div>
        </div>
        <button
          onClick={onRemove}
          style={{
            background: 'none',
            border: 'none',
            color: RED,
            opacity: 0.6,
            fontSize: 13,
            cursor: 'pointer',
            padding: 0,
            textDecoration: 'underline',
          }}
        >
          Remove
        </button>
      </div>
    </div>
  );
}
