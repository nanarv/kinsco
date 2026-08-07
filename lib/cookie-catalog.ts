export interface Piece {
  dx: number;
  dy: number;
  size: number;
}

export interface Base {
  id: string;
  name: string;
  src: string;
}

export interface Topping {
  id: string;
  name: string;
  src: string | null;
  pieces: Piece[];
}

export const BASES: Base[] = [
  { id: 'brownbutter', name: 'Brown Butter', src: '/base-brownbutter.png' },
  { id: 'matcha', name: 'Matcha', src: '/base-matcha.png' },
  { id: 'earlgrey', name: 'Earl Grey', src: '/base-earlgrey.png' },
  { id: 'blacksesame', name: 'Black Sesame', src: '/base-blacksesame.png' },
  { id: 'ube', name: 'Ube', src: '/base-ube.png' },
];

export const MIXINS: Topping[] = [
  { id: 'mochi', name: 'Mochi', src: '/top-mochi.png', pieces: [{ dx: 6, dy: -6, size: 130 }] },
  {
    id: 'mango',
    name: 'Mango',
    src: '/top-mango.png',
    pieces: [
      { dx: -58, dy: -62, size: 104 },
      { dx: 54, dy: -68, size: 78 },
    ],
  },
  { id: 'whitechoc', name: 'White Chocolate', src: '/top-whitechoc.png', pieces: [{ dx: -8, dy: -40, size: 150 }] },
  { id: 'rhubarb', name: 'Rhubarb', src: '/top-rhubarb.png', pieces: [{ dx: 30, dy: 40, size: 150 }] },
  { id: 'darkchoc', name: 'Dark Chocolate', src: '/top-darkchoc.png', pieces: [{ dx: -30, dy: 30, size: 160 }] },
  {
    id: 'blacksesamepaste',
    name: 'Black Sesame Paste',
    src: '/top-blacksesame.png',
    pieces: [{ dx: 40, dy: -30, size: 110 }],
  },
];

export const TOPPINGS: Topping[] = [
  { id: 'none', name: 'None', src: null, pieces: [] },
  { id: 'sesame', name: 'Toasted Sesame', src: '/top-sesame.png', pieces: [{ dx: 0, dy: 0, size: 250 }] },
  { id: 'coconut', name: 'Toasted Coconut', src: '/top-coconut.png', pieces: [{ dx: 0, dy: 0, size: 230 }] },
  {
    id: 'strawberry',
    name: 'Freeze-dried Strawberry',
    src: '/top-strawberry.png',
    pieces: [
      { dx: -78, dy: 46, size: 76 },
      { dx: 62, dy: 66, size: 52 },
    ],
  },
];

export const MAX_MIXINS = 3;

export const BASE_IDS = BASES.map((b) => b.id);
export const MIXIN_IDS = MIXINS.map((m) => m.id);
export const TOPPING_IDS = TOPPINGS.map((t) => t.id);

export interface MenuItem {
  name: string;
  desc: string;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    name: 'Mango Sticky Rice Cookie',
    desc: 'Brown-butter coconut cookie with a coconut mochi center, mango chunks, and toasted coconut flakes',
  },
  {
    name: 'Matcha Strawberry Cookie',
    desc: 'Matcha based cookie filled with a strawberry mochi center and finished with freeze-dried strawberry',
  },
  {
    name: 'Matcha Coconut Bun (Baked)',
    desc: 'Soft milk bread bun filled with rich, matcha coconut cream, topped with toasted coconut',
  },
  { name: 'Japanese Curry Bun (Baked)', desc: 'Soft milk bun filled with Japanese curry' },
];

export function findBase(id: string): Base | undefined {
  return BASES.find((b) => b.id === id);
}

export function findMixin(id: string): Topping | undefined {
  return MIXINS.find((m) => m.id === id);
}

export function findTopping(id: string): Topping | undefined {
  return TOPPINGS.find((t) => t.id === id);
}

export function summaryText(baseId: string, mixinIds: string[], toppingId: string): string {
  const base = findBase(baseId);
  const picked = MIXINS.filter((m) => mixinIds.includes(m.id)).map((m) => m.name);
  const topping = findTopping(toppingId);
  return (
    (base?.name ?? '') +
    (picked.length ? ' + ' + picked.join(' + ') : '') +
    (topping && topping.id !== 'none' ? ' + ' + topping.name : '')
  );
}
