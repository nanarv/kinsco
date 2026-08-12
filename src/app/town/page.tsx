import Link from 'next/link';
import { RED } from '@/lib/theme';

const AREAS = [
  { href: '/events', label: 'KINSCO CAFE' },
  { href: '/cookie-factory', label: 'PRODUCTION LAB' },
  { href: '/townhall', label: 'TOWNHALL' },
  { href: '/about', label: 'KIN’S HOME' },
];

export default function TownPage() {
  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 44px 96px',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 28,
          width: '100%',
          maxWidth: 1000,
        }}
      >
        {AREAS.map((area) => (
          <Link
            key={area.href}
            href={area.href}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              minHeight: 220,
              padding: '32px 28px',
              border: `3px solid ${RED}`,
              borderRadius: 18,
              color: RED,
              textDecoration: 'none',
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: -0.5,
            }}
          >
            {area.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
