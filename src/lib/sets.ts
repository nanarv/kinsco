// Shared shape for a "Set" (bundle) once resolved from the database — used by the
// pre-order page, the Events page, and checkout expansion. A set has real Prisma rows
// (Set, SetItem, PopUpFeaturedSet — see prisma/schema.prisma) and carries its own
// price, since a bundle is usually priced below the sum of its parts.
export interface ResolvedSetComponent {
  menuItemId: string;
  name: string;
  quantity: number;
}

export interface ResolvedSet {
  id: string;
  name: string;
  components: ResolvedSetComponent[];
  priceCents: number;
}

interface SetWithItems {
  id: string;
  name: string;
  priceCents: number;
  items: { quantity: number; menuItem: { id: string; name: string; priceCents: number } }[];
}

export function toResolvedSet(set: SetWithItems): ResolvedSet {
  const components = set.items.map((i) => ({
    menuItemId: i.menuItem.id,
    name: i.menuItem.name,
    quantity: i.quantity,
  }));
  // The bundle's own price, not the sum of its parts — sets are frequently discounted.
  return { id: set.id, name: set.name, components, priceCents: set.priceCents };
}
