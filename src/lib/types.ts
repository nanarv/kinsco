import type { Selection } from '@/lib/cookie-catalog';

export interface SavedCookie {
  id: string;
  cookieName: string;
  creatorName: string;
  base: Selection;
  mixins: Selection[];
  topping: Selection | null;
  imageDataUrl: string;
  createdAt: string;
}
