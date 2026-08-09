import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import DeletePopUpButton from '@/components/admin/DeletePopUpButton';

export const dynamic = 'force-dynamic';

const sectionLabelStyle = { fontSize: 11, fontWeight: 700, letterSpacing: 1.4, opacity: 0.6, marginBottom: 12 } as const;

function PopUpRow({ popUp }: { popUp: { id: string; name: string; eventDate: string; location: string } }) {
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
          {popUp.eventDate} · {popUp.location}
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
    <div style={{ padding: '44px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 32 }}>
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
