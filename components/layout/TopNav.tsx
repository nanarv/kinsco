'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

const LINKS = [
  { href: '/menu', label: 'Menu' },
  { href: '/events', label: 'Events' },
  { href: '/story', label: 'Story' },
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
        justifyContent: 'flex-end',
        gap: 28,
        padding: '24px 64px 24px 0',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
      }}
    >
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
      <Link
        href="/pre-order"
        style={{
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1.4,
          textDecoration: 'none',
          padding: '9px 20px',
          borderRadius: 100,
          background: RED,
          color: CREAM,
        }}
      >
        PRE-ORDER
      </Link>
    </nav>
  );
}
