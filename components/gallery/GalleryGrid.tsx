'use client';

import { useEffect, useState } from 'react';
import type { SavedCookie } from '@/lib/types';
import { getSavedCookies, removeCookie } from '@/lib/localGallery';
import GalleryCard from './GalleryCard';

export default function GalleryGrid() {
  const [items, setItems] = useState<SavedCookie[] | null>(null);

  useEffect(() => {
    // Reads localStorage after mount so the static export's pre-rendered HTML (no
    // window/localStorage at build time) matches the client's first render, avoiding
    // a hydration mismatch — this is not the cascading-render pattern the rule targets.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(getSavedCookies());
  }, []);

  function handleRemove(id: string) {
    removeCookie(id);
    setItems(getSavedCookies());
  }

  if (items === null) return null;

  if (items.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 0', fontSize: 18 }}>
        You haven&apos;t saved any cookies yet &mdash; build one and save it to see it here!
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 24,
      }}
    >
      {items.map((cookie) => (
        <GalleryCard key={cookie.id} cookie={cookie} onRemove={() => handleRemove(cookie.id)} />
      ))}
    </div>
  );
}
