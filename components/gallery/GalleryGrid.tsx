'use client';

import { useState } from 'react';
import { RED, CREAM } from '@/lib/theme';
import type { CookieSubmissionDTO } from '@/lib/types';
import GalleryCard from './GalleryCard';

export default function GalleryGrid({
  initialItems,
  initialCursor,
}: {
  initialItems: CookieSubmissionDTO[];
  initialCursor: string | null;
}) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/cookies?cursor=${encodeURIComponent(cursor)}`);
      const data = await res.json();
      setItems((prev) => [...prev, ...data.items]);
      setCursor(data.nextCursor);
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return <div style={{ textAlign: 'center', padding: '80px 0', fontSize: 18 }}>No cookies yet &mdash; be the first to build one!</div>;
  }

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 24,
        }}
      >
        {items.map((cookie) => (
          <GalleryCard key={cookie.id} cookie={cookie} />
        ))}
      </div>
      {cursor && (
        <div style={{ textAlign: 'center', marginTop: 40 }}>
          <button
            onClick={loadMore}
            disabled={loading}
            style={{
              padding: '14px 34px',
              borderRadius: 100,
              border: `3px solid ${RED}`,
              background: RED,
              color: CREAM,
              fontSize: 16,
              fontWeight: 500,
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
}
