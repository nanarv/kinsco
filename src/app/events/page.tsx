import { prisma } from '@/lib/prisma';
import { RED } from '@/lib/theme';
import EventCardStack, { type EventCardData } from '@/components/features/events/EventCardStack';
import type { EventStatus } from '@/lib/events';

export const dynamic = 'force-dynamic';

export default async function EventsPage() {
  const popUps = await prisma.popUp.findMany({
    where: { status: { not: 'draft' } },
    orderBy: { sortOrder: 'asc' },
    include: {
      featuredItems: {
        include: { menuItem: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  const events: EventCardData[] = popUps.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    desc: p.description,
    date: p.eventDate,
    time: p.eventTime,
    location: p.location,
    status: p.status as EventStatus,
    pickup: p.pickupNote,
    hostLabel: p.hostLabel,
    host: p.hostNote,
    items: p.featuredItems.map((f) => ({
      img: f.menuItem.imagePath,
      name: f.menuItem.name,
      note: f.note,
    })),
  }));

  return (
    <div>
      <header style={{ padding: '74px 44px 34px', maxWidth: 1180, margin: '0 auto' }}>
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

      <footer style={{ padding: '48px 44px 64px', borderTop: `2px solid ${RED}` }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ fontSize: 16 }}>
            Hosting something? <a href="mailto:hello@kinsco.cafe">Email us</a> about a pop-up.
          </div>
        </div>
      </footer>
    </div>
  );
}
