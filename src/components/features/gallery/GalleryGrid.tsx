'use client';

import { useEffect, useState } from 'react';
import type { SavedCookie } from '@/lib/types';
import { getSavedCookies, removeCookie, GALLERY_UPDATED_EVENT } from '@/lib/localGallery';
import GalleryCard from './GalleryCard';

export default function GalleryGrid() {
  const [items, setItems] = useState<SavedCookie[] | null>(null);

  useEffect(() => {
    // Reads localStorage after mount so the static export's pre-rendered HTML (no
    // window/localStorage at build time) matches the client's first render, avoiding
    // a hydration mismatch — this is not the cascading-render pattern the rule targets.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(getSavedCookies());

    // The builder can live on the same page as this grid (homepage), so saving a
    // cookie there won't otherwise trigger a re-render here — listen for our own
    // update signal so a new save appears immediately without a page reload.
    const onUpdate = () => setItems(getSavedCookies());
    window.addEventListener(GALLERY_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(GALLERY_UPDATED_EVENT, onUpdate);
  }, []);

  function handleRemove(id: string) {
    removeCookie(id); // dispatches GALLERY_UPDATED_EVENT, which the listener above picks up
  }

  if (items === null || items.length === 0) return null;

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
