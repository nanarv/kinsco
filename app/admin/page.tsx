import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import SeedButton from '@/components/admin/SeedButton';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const popUps = await prisma.popUp.findMany({ orderBy: { sortOrder: 'asc' } });

  return (
    <div style={{ padding: '44px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>Pop-ups</h1>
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
          + NEW POP-UP
        </Link>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {popUps.map((p) => (
          <Link
            key={p.id}
            href={`/admin/popups/${p.id}`}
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
              <div style={{ fontSize: 18, fontWeight: 500 }}>{p.name}</div>
              <div style={{ fontSize: 13, opacity: 0.7 }}>
                {p.eventDate} · {p.location}
              </div>
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 1.2,
                padding: '5px 12px',
                borderRadius: 100,
                border: `2px solid ${RED}`,
              }}
            >
              {p.status.toUpperCase()}
            </span>
          </Link>
        ))}
        {popUps.length === 0 && (
          <div style={{ fontSize: 14, opacity: 0.6, padding: '16px 0' }}>
            No pop-ups yet.
            <SeedButton />
          </div>
        )}
      </div>
    </div>
  );
}
