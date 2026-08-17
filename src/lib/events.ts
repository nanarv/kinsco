export type EventStatus = 'opening_soon' | 'open' | 'closed' | 'walkup' | 'past';

/**
 * The text inside the card's status pill.
 *
 * `opening_soon` interpolates the admin-entered date, which is why this is a
 * function rather than the static map it used to be. The date is free text, so it
 * falls back to a dateless phrasing when nobody has filled it in yet.
 */
export function statusLabel(status: EventStatus, preorderOpensOn = ''): string {
  if (status === 'opening_soon') {
    const on = preorderOpensOn.trim();
    return on ? `Pre-Order Opens ${on}` : 'Pre-Order Opening Soon';
  }
  const labels: Record<Exclude<EventStatus, 'opening_soon'>, string> = {
    open: 'Pre-Orders Open',
    closed: 'Pre-Orders Closed',
    walkup: 'Walk-Up Only',
    past: 'Past',
  };
  return labels[status];
}

/**
 * The card's call to action, or null when a status has nothing to act on.
 *
 * `opening_soon` will eventually get a "Get notified" button; until that's built,
 * showing one would be a dead control, so it returns null alongside `closed` and
 * `past`. Returning label and href together keeps them from drifting apart.
 *
 * Labels are title case, not the all-caps they used to be, so a card never shows
 * "Pre-Orders Open" and "PRE-ORDER HERE" as two spellings of the same phrase.
 */
export function ctaFor(status: EventStatus, slug: string): { label: string; href: string } | null {
  // Pre-orders now live on the standalone preorder.kinscocafe.com app, not
  // this site's own /pre-order route — see kinsco-order#10.
  if (status === 'open')
    return { label: 'Pre-Order Here', href: `https://preorder.kinscocafe.com/pre-order/${slug}` };
  // '/menu' has never existed, so this button 404'd on every walk-up card. The catalog is
  // the menu; the town hall speech bubble already calls it that.
  if (status === 'walkup') return { label: 'See the Menu', href: '/townhall/creations' };
  return null;
}
