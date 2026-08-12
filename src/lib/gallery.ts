import { prisma } from '@/lib/prisma';
import {
  BASES,
  MIXINS,
  TOPPINGS,
  MAX_MIXINS,
  getVariant,
  type FlavorFamily,
  type Selection,
} from '@/lib/cookie-catalog';

// Kept out of preorderImages.ts's MANAGED_PREFIXES on purpose: that pruner deletes any
// blob under a managed prefix that no PopUp/MenuItem references, which is every gallery
// image. Gallery blobs are instead deleted alongside their row (see the admin route).
export const GALLERY_IMAGE_PREFIX = 'gallery-cookies/';

export const MAX_COOKIE_NAME = 60;
export const MAX_CREATOR_NAME = 40;

/** The spec sheet's catalog number: CK-0001, CK-0042, CK-1234. Padded to four digits
 * and no further — the thousandth cookie is a good problem, and CK-10000 still reads. */
export function formatSku(skuNumber: number): string {
  return `CK-${String(skuNumber).padStart(4, '0')}`;
}

/** What a gallery card renders. Deliberately excludes `email` — it's collected for the
 * "we'll email you if it gets baked" promise, not for publishing. */
export interface GalleryCookieView {
  id: string;
  sku: string;
  cookieName: string;
  creatorName: string;
  description: string;
  imageUrl: string;
  voteCount: number;
}

export async function listGalleryCookies(): Promise<GalleryCookieView[]> {
  const cookies = await prisma.galleryCookie.findMany({
    // Still newest-first: the gallery is a record of what people made, not a leaderboard.
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      skuNumber: true,
      cookieName: true,
      creatorName: true,
      description: true,
      imageUrl: true,
      voteCount: true,
    },
  });

  return cookies.map(({ skuNumber, ...cookie }) => ({ ...cookie, sku: formatSku(skuNumber) }));
}

/** Narrows an untrusted `{ familyId, variantId }` to a Selection that actually exists in
 * the catalog, so a hand-rolled POST can't persist a recipe the site can't render. */
function parseSelection(value: unknown, families: FlavorFamily[]): Selection | null {
  if (typeof value !== 'object' || value === null) return null;
  const { familyId, variantId } = value as Record<string, unknown>;
  if (typeof familyId !== 'string' || typeof variantId !== 'string') return null;

  const family = families.find((f) => f.id === familyId);
  if (!family) return null;
  // Every family has shades today; one without them would only accept the default id.
  if (family.variants.length > 0 && !getVariant(family, variantId)) return null;

  return { familyId, variantId };
}

export interface ParsedRecipe {
  base: Selection;
  mixins: Selection[];
  topping: Selection | null;
}

export function parseRecipe(body: Record<string, unknown>): ParsedRecipe | null {
  const base = parseSelection(body.base, BASES);
  if (!base) return null;

  const rawMixins = Array.isArray(body.mixins) ? body.mixins : [];
  if (rawMixins.length > MAX_MIXINS) return null;
  const mixins: Selection[] = [];
  for (const raw of rawMixins) {
    const mixin = parseSelection(raw, MIXINS);
    if (!mixin) return null;
    // Duplicates would double up in the blurb ("with chocolate chunks and chocolate
    // chunks") — the builder can't produce them, so reject rather than dedupe.
    if (mixins.some((m) => m.familyId === mixin.familyId)) return null;
    mixins.push(mixin);
  }

  const topping = body.topping == null ? null : parseSelection(body.topping, TOPPINGS);
  if (body.topping != null && !topping) return null;

  return { base, mixins, topping };
}
