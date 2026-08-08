'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RED } from '@/lib/theme';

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
    </nav>
  );
}
