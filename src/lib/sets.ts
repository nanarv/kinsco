// Shared shape for a "Set" (bundle) once resolved from the database — used by the
// pre-order page, the Events page, and checkout expansion. A set has real Prisma rows
// (Set, SetItem, PopUpFeaturedSet — see prisma/schema.prisma) but its price is never
// stored; it's always the sum of its SetItem components' current MenuItem prices, so
// admin can freely reprice a menu item without needing to touch any set.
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
  items: { quantity: number; menuItem: { id: string; name: string; priceCents: number } }[];
}

export function toResolvedSet(set: SetWithItems): ResolvedSet {
  const components = set.items.map((i) => ({
    menuItemId: i.menuItem.id,
    name: i.menuItem.name,
    quantity: i.quantity,
  }));
  const priceCents = set.items.reduce((sum, i) => sum + i.menuItem.priceCents * i.quantity, 0);
  return { id: set.id, name: set.name, components, priceCents };
}
