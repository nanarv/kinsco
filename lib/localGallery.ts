import type { SavedCookie } from '@/lib/types';

const STORAGE_KEY = 'kinsco:my-cookies';

// The native `storage` event only fires in *other* tabs, not the document that made
// the change — but the builder and the gallery grid can be on the same page, so we
// need our own signal to tell any mounted GalleryGrid to re-read localStorage.
export const GALLERY_UPDATED_EVENT = 'kinsco:gallery-updated';

function notifyUpdated(): void {
  window.dispatchEvent(new Event(GALLERY_UPDATED_EVENT));
}

export function getSavedCookies(): SavedCookie[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCookie(cookie: Omit<SavedCookie, 'id' | 'createdAt'>): SavedCookie {
  const saved: SavedCookie = {
    ...cookie,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const existing = getSavedCookies();
  const next = [saved, ...existing];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notifyUpdated();
  return saved;
}

export function removeCookie(id: string): void {
  const next = getSavedCookies().filter((c) => c.id !== id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notifyUpdated();
}
