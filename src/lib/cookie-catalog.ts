export interface Piece {
  dx: number;
  dy: number;
  size: number;
}

export interface ShadeVariant {
  id: string;
  label: string;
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
  defaultSrc: string;
  pieces: Piece[];
  variants: ShadeVariant[];
}

export interface Selection {
  familyId: string;
  variantId: string;
}

const SIMULATED_SHADES: ShadeVariant[] = [
  { id: 'light', label: 'Light', swatchColor: '#E4C9A0', filter: 'brightness(1.25) saturate(0.85)' },
  { id: 'classic', label: 'Classic', swatchColor: '#A6342A', filter: 'none' },
  { id: 'dark', label: 'Dark', swatchColor: '#4A1D16', filter: 'brightness(0.75) contrast(1.15) saturate(1.05)' },
];

export const BASES: FlavorFamily[] = [
  { id: 'brownbutter', name: 'Brown Butter', defaultSrc: '/base-brownbutter.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'matcha', name: 'Matcha', defaultSrc: '/base-matcha.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'earlgrey', name: 'Earl Grey', defaultSrc: '/base-earlgrey.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'blacksesame', name: 'Black Sesame', defaultSrc: '/base-blacksesame.webp', pieces: [], variants: SIMULATED_SHADES },
  { id: 'ube', name: 'Ube', defaultSrc: '/base-ube.webp', pieces: [], variants: SIMULATED_SHADES },
];

export const MIXINS: FlavorFamily[] = [
  { id: 'mochi', name: 'Mochi', defaultSrc: '/top-mochi.webp', pieces: [{ dx: 6, dy: -6, size: 130 }], variants: SIMULATED_SHADES },
  {
    id: 'mango',
    name: 'Mango',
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
    defaultSrc: '/top-darkchoc.webp',
    pieces: [{ dx: -30, dy: 30, size: 160 }],
    variants: [
      { id: 'white', label: 'White', swatchColor: '#F3E7C9', src: '/top-whitechoc.webp' },
      { id: 'milk', label: 'Milk', swatchColor: '#8A5A2E', src: '/top-darkchoc.webp', filter: 'brightness(1.35) saturate(0.9) sepia(0.12)' },
      { id: 'dark', label: 'Dark', swatchColor: '#2E1B12', src: '/top-darkchoc.webp' },
    ],
  },
  { id: 'rhubarb', name: 'Rhubarb', defaultSrc: '/top-rhubarb.webp', pieces: [{ dx: 30, dy: 40, size: 150 }], variants: SIMULATED_SHADES },
  {
    id: 'blacksesamepaste',
    name: 'Black Sesame Paste',
    defaultSrc: '/top-blacksesame.webp',
    pieces: [{ dx: 40, dy: -30, size: 110 }],
    variants: SIMULATED_SHADES,
  },
];

export const TOPPINGS: FlavorFamily[] = [
  { id: 'none', name: 'None', defaultSrc: '', pieces: [], variants: [] },
  { id: 'sesame', name: 'Toasted Sesame', defaultSrc: '/top-sesame.webp', pieces: [{ dx: 0, dy: 0, size: 250 }], variants: SIMULATED_SHADES },
  { id: 'coconut', name: 'Toasted Coconut', defaultSrc: '/top-coconut.webp', pieces: [{ dx: 0, dy: 0, size: 230 }], variants: SIMULATED_SHADES },
  {
    id: 'strawberry',
    name: 'Freeze-dried Strawberry',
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

export function summaryText(base: Selection | null, mixins: Selection[], topping: Selection | null): string {
  const parts: string[] = [];

  if (base) {
    const baseFamily = findBase(base.familyId);
    if (baseFamily) parts.push(labelFor(baseFamily, base.variantId));
  }

  for (const m of mixins) {
    const family = findMixinFamily(m.familyId);
    if (family) parts.push(labelFor(family, m.variantId));
  }

  if (topping && topping.familyId !== 'none') {
    const toppingFamily = findTopping(topping.familyId);
    if (toppingFamily) parts.push(labelFor(toppingFamily, topping.variantId));
  }

  return parts.join(' + ');
}
