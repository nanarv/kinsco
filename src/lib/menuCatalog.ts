import { prisma } from '@/lib/prisma';

/**
 * Which run of catalog numbers a product belongs to, read off its name — cookies are
 * numbered CK-001 up, buns BN-001 up. `pan` catches Japanese Kare Pan, a curry bun that
 * never says "bun". Anything that's neither (a future tart, a drink) falls back to KC so
 * it still gets a number instead of an empty label.
 */
export type ProductCategory = 'CK' | 'BN' | 'KC';

function skuPrefix(name: string): ProductCategory {
  if (/\bcookies?\b/i.test(name)) return 'CK';
  if (/\bbuns?\b|\bpan\b/i.test(name)) return 'BN';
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

/**
 * Every pastry on the menu, photographed ones first.
 *
 * Deliberately not filtered by `isActive`: that flag only decides what's orderable on
 * /pre-order, and a retired pastry is exactly the kind of thing a creations page is for.
 */
export async function listProductCreations(): Promise<ProductCreation[]> {
  const items = await prisma.menuItem.findMany({
    // Catalog numbers are assigned from this order, not from sortOrder: sortOrder is the
    // admin's display preference and gets dragged around on the Menu page, while
    // (createdAt, id) is the order items were added and survives a reorder or a rename.
    // `id` is the tiebreak because the existing rows were seeded in bulk and share a
    // createdAt to the millisecond. A deleted item still shifts every number after it —
    // the alternative is a real autoincrement column on MenuItem, worth adding if these
    // numbers ever get printed on packaging.
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, description: true, imagePath: true, sortOrder: true },
  });

  // Each prefix has its own run, so the cookies read CK-001…CK-010 and the buns
  // BN-001…BN-007 rather than sharing one sequence with gaps in it.
  const nextInRun = new Map<string, number>();

  return items
    .map((item) => {
      const prefix = skuPrefix(item.name);
      const catalogNumber = (nextInRun.get(prefix) ?? 0) + 1;
      nextInRun.set(prefix, catalogNumber);
      return { item, prefix, sku: formatProductSku(prefix, catalogNumber) };
    })
    // Display order is the menu's own, except that anything without a photo sinks to the
    // bottom — a run of empty frames in the middle of the grid reads as broken.
    .sort(
      (a, b) =>
        Number(Boolean(b.item.imagePath)) - Number(Boolean(a.item.imagePath)) ||
        a.item.sortOrder - b.item.sortOrder,
    )
    .map(({ item, prefix, sku }) => ({
      id: item.id,
      sku,
      category: prefix,
      name: item.name,
      description: item.description,
      imagePath: item.imagePath,
    }));
}
