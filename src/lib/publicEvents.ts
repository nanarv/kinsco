import type { EventStatus } from '@/lib/events';

// Events now live entirely in the preorder app's database (kinsco-order#11) — this
// site has no events/menu-items tables of its own any more.
const PUBLIC_EVENTS_URL = 'https://preorder.kinscocafe.com/api/public/events';

export interface PublicEvent {
  id: string;
  slug: string;
  name: string;
  status: EventStatus;
  description: string;
  eventDate: string;
  eventTime: string;
  location: string;
  preorderOpensOn: string;
  infoNote: string;
  sortOrder: number;
  featuredItems: { name: string; imagePath: string | null }[];
}

export async function fetchPublicEvents(): Promise<PublicEvent[]> {
  const res = await fetch(PUBLIC_EVENTS_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
  const data: { events: PublicEvent[] } = await res.json();
  return data.events;
}
