import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import DeletePopUpButton from '@/components/features/admin/DeletePopUpButton';

export const dynamic = 'force-dynamic';

const sectionLabelStyle = { fontSize: 11, fontWeight: 700, letterSpacing: 1.4, opacity: 0.6, marginBottom: 2 } as const;

// eventDate is free-text (e.g. "Orders open Friday, September 4") since some events use a
// rolling window instead of a single date — this admin summary just wants the date itself.
function bareDate(eventDate: string): string {
  return eventDate.replace(/^orders open\s+/i, '');
}

// eventTime is also free-text and sometimes holds a pickup window (e.g. "Pickup Sept
// 12–13, 11 AM – 5 PM") instead of the event's own time — not useful in this summary.
function bareTime(eventTime: string): string {
  return /^pickup\b/i.test(eventTime) ? '' : eventTime;
}

function PopUpRow({ popUp }: { popUp: { id: string; name: string; eventDate: string; eventTime: string } }) {
  return (
    <Link
      href={`/admin/popups/${popUp.id}`}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        padding: '16px 0',
        borderBottom: `1px solid ${RED}`,
        textDecoration: 'none',
      }}
    >
      <div>
        <div style={{ fontSize: 18, fontWeight: 500 }}>{popUp.name}</div>
        <div style={{ fontSize: 13, opacity: 0.7 }}>
          {[bareDate(popUp.eventDate), bareTime(popUp.eventTime)].filter(Boolean).join(' ')}
        </div>
      </div>
      <DeletePopUpButton popUpId={popUp.id} popUpName={popUp.name} />
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const popUps = await prisma.popUp.findMany({ orderBy: { sortOrder: 'asc' } });
  const activePopUps = popUps.filter((p) => p.status !== 'past');
  const pastPopUps = popUps.filter((p) => p.status === 'past');

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>Events</h1>
        <Link
          href="/admin/popups/new"
          style={{
            padding: '10px 22px',
            borderRadius: 100,
            border: `2px solid ${RED}`,
            background: RED,
            color: CREAM,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            textDecoration: 'none',
          }}
        >
          + NEW EVENT
        </Link>
      </div>

      {activePopUps.length > 0 && <div style={sectionLabelStyle}>CURRENT</div>}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {activePopUps.map((p) => (
          <PopUpRow key={p.id} popUp={p} />
        ))}
        {popUps.length === 0 && <div style={{ fontSize: 14, opacity: 0.6, padding: '16px 0' }}>No events yet.</div>}
      </div>

      {pastPopUps.length > 0 && (
        <div style={{ marginTop: 44 }}>
          <div style={sectionLabelStyle}>PAST</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {pastPopUps.map((p) => (
              <PopUpRow key={p.id} popUp={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
