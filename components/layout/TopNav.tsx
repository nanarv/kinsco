import Link from 'next/link';
import { RED } from '@/lib/theme';

const LINKS = [
  { href: '/menu', label: 'Menu' },
  { href: '/events', label: 'Events' },
  { href: '/story', label: 'Story' },
];

export default function TopNav() {
  return (
    <nav
      style={{
        position: 'relative',
        zIndex: 20,
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 32,
        padding: '24px 64px 24px 0',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
      }}
    >
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          style={{ fontSize: 15, fontWeight: 500, color: RED, textDecoration: 'none' }}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
