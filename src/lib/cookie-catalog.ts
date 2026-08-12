export interface Piece {
  dx: number;
  dy: number;
  size: number;
}

export interface ShadeVariant {
  id: string;
  label: string;
  /** Qualifier prepended to the family's `descriptor` in gallery blurbs ("dark" +
   * "chocolate chunks"). Only set where the variant is a real flavor difference —
   * the simulated shades are a visual tint, so naming them would describe a taste
   * that isn't there. */
  descriptor?: string;
  /** Approximate swatch color for the palette UI — not a pixel-accurate preview of the
   * filtered image, since that would require rendering each combination to check. */
  swatchColor: string;
  /** A real distinct art asset for this shade, when we have one (e.g. white vs dark chocolate). */
  src?: string;
  /** CSS filter applied to the family's defaultSrc when no distinct asset exists, to
   * simulate a lighter/darker version of the same sticker. */
  filter?: string;
}

export interface FlavorFamily {
  id: string;
  name: string;
  /** Lowercase noun phrase used to build a gallery card's blurb — "brown-butter"
   * reads as `Brown-butter cookie`, "dark chocolate chunks" as `with dark chocolate
   * chunks`. Separate from `name`, which is a button label and stays title-case. */
  descriptor: string;
  defaultSrc: string;
  pieces: Piece[];
  variants: ShadeVariant[];
  /** The variant this family starts on. Only needed where a family defines its own
   * variants instead of the shared shades — those have no "classic" to land on. */
  defaultVariant?: string;
  /** Allergens this flavor introduces, on top of the dough's own. Omitted where it
   * adds none beyond wheat/milk/eggs. */
  allergens?: string[];
}

/**
 * The variant id a family should start on when it's first selected.
 *
 * Every selection must name a variant the family actually has: the gallery validates
 * recipes against the catalog before storing them, and assuming a universal "classic"
 * is what let Chocolate (White/Milk/Dark) produce an unsaveable selection.
 */
export function defaultVariantId(family: FlavorFamily): string {
  if (family.variants.length === 0) return 'classic';
  const preferred = family.defaultVariant ?? 'classic';
  return (family.variants.find((v) => v.id === preferred) ?? family.variants[0]).id;
}

// A type alias rather than an interface so it carries an implicit index signature —
// interfaces don't, and Prisma's Json input types reject them when a recipe is persisted.
export type Selection = {
  familyId: string;
  variantId: string;
};

const SIMULATED_SHADES: ShadeVariant[] = [
  { id: 'light', label: 'Light', swatchColor: '#E4C9A0', filter: 'brightness(1.25) saturate(0.85)' },
  { id: 'classic', label: 'Classic', swatchColor: '#A6342A', filter: 'none' },
  { id: 'dark', label: 'Dark', swatchColor: '#4A1D16', filter: 'brightness(0.75) contrast(1.15) saturate(1.05)' },
];

export const BASES: FlavorFamily[] = [
  { id: 'brownbutter', name: 'Brown Butter', descriptor: 'Brown-butter', defaultSrc: '/base-brownbutter.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'matcha', name: 'Matcha', descriptor: 'Matcha', defaultSrc: '/base-matcha.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'earlgrey', name: 'Earl Grey', descriptor: 'Earl grey', defaultSrc: '/base-earlgrey.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'blacksesame', name: 'Black Sesame', descriptor: 'Black sesame', allergens: ['Sesame'], defaultSrc: '/base-blacksesame.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'ube', name: 'Ube', descriptor: 'Ube', defaultSrc: '/base-ube.webp', pieces: [], variants: SIMULATED_SHADES },
];

export const MIXINS: FlavorFamily[] = [
  { id: 'mochi', name: 'Mochi', descriptor: 'chewy mochi', defaultSrc: '/top-mochi.webp', pieces: [{ dx: 6, dy: -6, size: 130 }], variants: SIMULATED_SHADES },
  {
    id: 'mango',
    name: 'Mango',
    descriptor: 'ripe mango',
    defaultSrc: '/top-mango.webp',
    pieces: [
      { dx: -58, dy: -62, size: 104 },
      { dx: 54, dy: -68, size: 78 },
    ],
    variants: SIMULATED_SHADES,
  },
  {
    id: 'chocolate',
    name: 'Chocolate',
    descriptor: 'chocolate chunks',
    allergens: ['Soy'], // lecithin in the couverture
    defaultSrc: '/top-darkchoc.webp',
    pieces: [{ dx: -30, dy: 30, size: 160 }],
    // Matches defaultSrc, so picking Chocolate looks exactly as it did before this
    // family got an explicit starting variant.
    defaultVariant: 'dark',
    variants: [
      { id: 'white', label: 'White', descriptor: 'white', swatchColor: '#F3E7C9', src: '/top-whitechoc.webp' },
      { id: 'milk', label: 'Milk', descriptor: 'milk', swatchColor: '#8A5A2E', src: '/top-darkchoc.webp', filter: 'brightness(1.35) saturate(0.9) sepia(0.12)' },
      { id: 'dark', label: 'Dark', descriptor: 'dark', swatchColor: '#2E1B12', src: '/top-darkchoc.webp' },
    ],
  },
  { id: 'rhubarb', name: 'Rhubarb', descriptor: 'tart rhubarb', defaultSrc: '/top-rhubarb.webp', pieces: [{ dx: 30, dy: 40, size: 150 }], variants: SIMULATED_SHADES },
  {
    id: 'blacksesamepaste',
    name: 'Black Sesame Paste',
    descriptor: 'black sesame paste',
    allergens: ['Sesame'],
    defaultSrc: '/top-blacksesame.webp',
    pieces: [{ dx: 40, dy: -30, size: 110 }],
    variants: SIMULATED_SHADES,
  },
];

export const TOPPINGS: FlavorFamily[] = [
  // No "None" entry: a topping is optional, so not choosing one is simply leaving all
  // of these unselected (clicking the selected one again clears it).
  { id: 'sesame', name: 'Toasted Sesame', descriptor: 'toasted sesame', allergens: ['Sesame'], defaultSrc: '/top-sesame.webp', pieces: [{ dx: 0, dy: 0, size: 250 }], variants: SIMULATED_SHADES },
  { id: 'coconut', name: 'Toasted Coconut', descriptor: 'toasted coconut', allergens: ['Coconut'], defaultSrc: '/top-coconut.webp', pieces: [{ dx: 0, dy: 0, size: 230 }], variants: SIMULATED_SHADES },
  {
    id: 'strawberry',
    name: 'Freeze-dried Strawberry',
    descriptor: 'freeze-dried strawberries',
    defaultSrc: '/top-strawberry.webp',
    pieces: [
      { dx: -78, dy: 46, size: 76 },
      { dx: 62, dy: 66, size: 52 },
    ],
    variants: SIMULATED_SHADES,
  },
];

export const MAX_MIXINS = 3;

export function findBase(id: string): FlavorFamily | undefined {
  return BASES.find((b) => b.id === id);
}

export function findMixinFamily(id: string): FlavorFamily | undefined {
  return MIXINS.find((m) => m.id === id);
}

export function findTopping(id: string): FlavorFamily | undefined {
  return TOPPINGS.find((t) => t.id === id);
}

export function getVariant(family: FlavorFamily, variantId: string): ShadeVariant | undefined {
  return family.variants.find((v) => v.id === variantId);
}

/** Resolves which image src + CSS filter to render for a family+variant selection. */
export function resolveArt(family: FlavorFamily, variantId: string): { src: string; filter: string } {
  const variant = getVariant(family, variantId);
  return { src: variant?.src ?? family.defaultSrc, filter: variant?.filter ?? 'none' };
}

function labelFor(family: FlavorFamily, variantId: string): string {
  const variant = getVariant(family, variantId);
  // Chocolate's variants are distinct flavors (White/Milk/Dark), always worth naming;
  // shade variants elsewhere are only worth naming when they deviate from "Classic".
  const alwaysShow = family.id === 'chocolate';
  if (!variant || (variant.id === 'classic' && !alwaysShow)) return family.name;
  return `${family.name} (${variant.label})`;
}

export interface CookieComponent {
  label: string;
  /** Which part of the build this names, so a caller can find the art it refers to —
   * the spec sheet points each callout at the piece it describes. */
  kind: 'base' | 'mixin' | 'topping';
  familyId: string;
}

/** Every chosen component, in build order (base first) — the spec sheet's callouts. */
export function componentList(base: Selection | null, mixins: Selection[], topping: Selection | null): CookieComponent[] {
  const parts: CookieComponent[] = [];

  if (base) {
    const baseFamily = findBase(base.familyId);
    if (baseFamily) parts.push({ label: labelFor(baseFamily, base.variantId), kind: 'base', familyId: base.familyId });
  }

  for (const m of mixins) {
    const family = findMixinFamily(m.familyId);
    if (family) parts.push({ label: labelFor(family, m.variantId), kind: 'mixin', familyId: m.familyId });
  }

  if (topping) {
    const toppingFamily = findTopping(topping.familyId);
    if (toppingFamily) parts.push({ label: labelFor(toppingFamily, topping.variantId), kind: 'topping', familyId: topping.familyId });
  }

  return parts;
}

// Every cookie shares a butter-and-flour dough, so these hold no matter what's picked.
const DOUGH_ALLERGENS = ['Wheat', 'Milk', 'Eggs'];

/** The spec sheet's allergen line, accumulated from whatever the build actually
 * contains — the same "fill in the blank" idea as the gallery description. */
export function allergensFor(base: Selection | null, mixins: Selection[], topping: Selection | null): string[] {
  const found = new Set(DOUGH_ALLERGENS);

  const add = (family: FlavorFamily | undefined) => {
    for (const allergen of family?.allergens ?? []) found.add(allergen);
  };

  if (base) add(findBase(base.familyId));
  for (const m of mixins) add(findMixinFamily(m.familyId));
  if (topping) add(findTopping(topping.familyId));

  return [...found];
}

/** The family's descriptor, qualified by the variant when the variant is a real
 * flavor rather than a tint — "chocolate chunks" vs "dark chocolate chunks". */
function descriptorFor(family: FlavorFamily, variantId: string): string {
  const qualifier = getVariant(family, variantId)?.descriptor;
  return qualifier ? `${qualifier} ${family.descriptor}` : family.descriptor;
}

/** "a", "a and b", "a, b, and c" */
function joinPhrases(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * The menu-style blurb printed under a cookie's name in the gallery — the same shape
 * as the real menu's copy ("Brown-butter cookie with chocolate chunks and tamarind."),
 * assembled from whatever the builder picked.
 */
export function describeCookie(base: Selection, mixins: Selection[], topping: Selection | null): string {
  const baseFamily = findBase(base.familyId);
  const opening = baseFamily ? descriptorFor(baseFamily, base.variantId) : 'Mystery';

  const mixinPhrases = mixins
    .map((m) => {
      const family = findMixinFamily(m.familyId);
      return family ? descriptorFor(family, m.variantId) : null;
    })
    .filter((p): p is string => !!p);

  // The topping is just another item in the list — the blurb reads as a flavor list, so
  // it doesn't need its own clause to mark that it sat on top rather than mixed in.
  const toppingFamily = topping ? findTopping(topping.familyId) : undefined;
  const phrases = [...mixinPhrases];
  if (toppingFamily) phrases.push(descriptorFor(toppingFamily, topping!.variantId));

  const sentence = phrases.length > 0 ? `${opening} cookie with ${joinPhrases(phrases)}` : `${opening} cookie`;
  return `${sentence}.`;
}
