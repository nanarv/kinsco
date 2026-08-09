export type EventStatus = 'open' | 'walkup' | 'past';

export const STATUS_LABELS: Record<EventStatus, string> = {
  open: 'Pre-orders open',
  walkup: 'Walk-up only',
  past: 'Past',
};

export const CTA_LABELS: Record<EventStatus, string> = {
  open: 'PRE-ORDER FOR THIS EVENT',
  walkup: 'SEE THE MENU',
  past: 'GET NOTIFIED',
};

export function ctaHref(status: EventStatus, slug: string): string {
  if (status === 'open') return `/pre-order?event=${slug}`;
  if (status === 'walkup') return '/menu';
  return '#'; // past — not wired, per the design handoff (Phase 2)
}
