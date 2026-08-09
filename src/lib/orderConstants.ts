// Split out from lib/orders.ts so client components can import these without
// pulling in the Prisma client (which lib/orders.ts depends on and must stay
// server-only).
export const TAX_RATE = 0.1025; // Chicago sales tax — matches the design handoff's default
export const MIN_ITEMS = 3;
