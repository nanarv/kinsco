import EventCardStack, { type EventCardData } from '@/components/features/events/EventCardStack';
import { fetchPublicEvents } from '@/lib/publicEvents';

export const dynamic = 'force-dynamic';

export default async function EventsPage() {
  const publicEvents = await fetchPublicEvents();

  const events: EventCardData[] = [...publicEvents]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((e) => ({
      id: e.id,
      slug: e.slug,
      name: e.name,
      desc: e.description,
      date: e.eventDate,
      time: e.eventTime,
      location: e.location,
      status: e.status,
      preorderOpensOn: e.preorderOpensOn,
      info: e.infoNote,
      // Per-item annotations ("Weekend only", "×2 per box") aren't part of the
      // preorder app's featured-item data — see kinsco-order#11's plan.
      items: e.featuredItems.map((f) => ({ img: f.imagePath, name: f.name, note: '' })),
    }));

  return (
    <div>
      {/* Vertical padding only — the column and gutter come from the layout. */}
      <header style={{ padding: '40px 0 34px' }}>
        <h1
          className="events-title"
          style={{
            fontWeight: 700,
            letterSpacing: -2,
            lineHeight: 0.98,
            margin: 0,
          }}
        >
          Where to find us next
        </h1>
        {/* Held on one line by shrinking with the viewport. Below ~620px the
            checkerboard border leaves too little room for that to stay legible,
            so it wraps instead of shrinking further. */}
        <style>{`
          .events-title { white-space: nowrap; font-size: clamp(30px, 5.4vw, 64px); }
          @media (max-width: 620px) {
            .events-title { white-space: normal; font-size: 34px; }
          }
        `}</style>
      </header>

      <EventCardStack events={events} />
    </div>
  );
}
