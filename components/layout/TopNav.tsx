'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RED } from '@/lib/theme';

const LINKS = [
  { href: '/events', label: 'Events' },
  { href: '/feedback', label: 'Feedback' },
];

export default function TopNav() {
  const pathname = usePathname();

  return (
    <nav
      style={{
        position: 'relative',
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 28,
        padding: '16px 64px 16px 24px',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
      }}
    >
      <Link href="/" style={{ display: 'block', lineHeight: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bunmascot-crown-thicker.png" alt="Kinsco home" style={{ height: 48, width: 'auto', display: 'block' }} />
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
        {LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                fontSize: 15,
                fontWeight: 500,
                color: RED,
                textDecoration: 'none',
                borderBottom: active ? `2px solid ${RED}` : '2px solid transparent',
                paddingBottom: 2,
              }}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
