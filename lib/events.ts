export type EventStatus = 'open' | 'few' | 'walkup' | 'soldout' | 'past';

export const STATUS_LABELS: Record<EventStatus, string> = {
  open: 'Pre-order open',
  few: 'Few spots left',
  walkup: 'Walk-up only',
  soldout: 'Sold out',
  past: 'Past',
};

export const CTA_LABELS: Record<EventStatus, string> = {
  open: 'PRE-ORDER FOR THIS EVENT',
  few: 'PRE-ORDER A BOX',
  walkup: 'SEE THE MENU',
  soldout: 'JOIN THE WAITLIST',
  past: 'GET NOTIFIED',
};

export function ctaHref(status: EventStatus, slug: string): string {
  if (status === 'open' || status === 'few') return `/pre-order?event=${slug}`;
  if (status === 'walkup') return '/menu';
  return '#'; // soldout/past — not wired, per the design handoff (Phase 2)
}
