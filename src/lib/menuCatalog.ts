/**
 * Which run of catalog numbers a product belongs to — cookies are numbered CK-001 up,
 * buns BN-001 up, anything else falls back to KC. Kept as a type here even though the
 * data source (a global menu-item catalog) doesn't exist yet — see kinsco-order#13 —
 * so CreationsCatalog/CreationCard keep their shape for whenever it's built.
 */
export type ProductCategory = 'CK' | 'BN' | 'KC';

/** One product as the Creations grid renders it. */
export interface ProductCreation {
  id: string;
  sku: string;
  category: ProductCategory;
  name: string;
  description: string;
  imagePath: string | null;
}
