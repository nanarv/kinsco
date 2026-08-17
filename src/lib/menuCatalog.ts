/**
 * Which run of catalog numbers a product belongs to — cookies are numbered CK-001 up,
 * buns BN-001 up. `pan` catches Japanese Kare Pan, a curry bun that never says "bun".
 * Anything else falls back to KC so it still gets a number instead of an empty label.
 * Matched against the item's category *and* name (the admin-set category on
 * preorder.kinscocafe.com's catalog is free text, so this can't rely on name alone the
 * way the old menu-item-per-row version did).
 */
export type ProductCategory = 'CK' | 'BN' | 'KC';

function skuPrefix(category: string, name: string): ProductCategory {
  const haystack = `${category} ${name}`;
  if (/\bcookies?\b/i.test(haystack)) return 'CK';
  if (/\bbuns?\b|\bpan\b/i.test(haystack)) return 'BN';
  return 'KC';
}

/** The catalog number under each product on the Creations page: CK-001, BN-007. Three
 * digits for a menu that grows a few items a season. Note the cookie gallery numbers
 * customer-designed cookies CK-0001 (four digits, see formatSku in lib/gallery.ts) — same
 * prefix, different run, so don't read a CK number without knowing which catalog it's from. */
export function formatProductSku(prefix: string, catalogNumber: number): string {
  return `${prefix}-${String(catalogNumber).padStart(3, '0')}`;
}

/** One product as the Creations grid renders it. */
export interface ProductCreation {
  id: string;
  sku: string;
  /** Which run the item belongs to. Same value the sku is prefixed with, kept as its own
   * field so the Creations filter matches on it rather than parsing the sku string. */
  category: ProductCategory;
  name: string;
  description: string;
  imagePath: string | null;
}

interface CatalogApiItem {
  id: string;
  category: string;
  name: string;
  description: string | null;
  imagePath: string | null;
}

// The catalog now lives entirely in the preorder app's database
// (kinsco-order#13) — this site has no menu-item table of its own any more.
const PUBLIC_CATALOG_URL = 'https://preorder.kinscocafe.com/api/public/catalog-items';

/**
 * Every pastry in the shared catalog, photographed ones first.
 *
 * Deliberately not filtered by any "active" flag: the catalog has no such concept (it's
 * a library of items, not a live storefront), and a retired pastry is exactly the kind
 * of thing a creations page is for.
 */
export async function listProductCreations(): Promise<ProductCreation[]> {
  const res = await fetch(PUBLIC_CATALOG_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch catalog: ${res.status}`);
  const data: { items: CatalogApiItem[] } = await res.json();

  // Each prefix has its own run, so the cookies read CK-001…CK-010 and the buns
  // BN-001…BN-007 rather than sharing one sequence with gaps in it. The catalog API
  // already orders by (category, name); that's a fine, stable display order here too.
  const nextInRun = new Map<string, number>();

  return data.items
    .map((item) => {
      const prefix = skuPrefix(item.category, item.name);
      const catalogNumber = (nextInRun.get(prefix) ?? 0) + 1;
      nextInRun.set(prefix, catalogNumber);
      return { item, prefix, sku: formatProductSku(prefix, catalogNumber) };
    })
    // Anything without a photo sinks to the bottom — a run of empty frames in the
    // middle of the grid reads as broken.
    .sort((a, b) => Number(Boolean(b.item.imagePath)) - Number(Boolean(a.item.imagePath)))
    .map(({ item, prefix, sku }) => ({
      id: item.id,
      sku,
      category: prefix,
      name: item.name,
      description: item.description ?? '',
      imagePath: item.imagePath,
    }));
}
