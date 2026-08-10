import Link from 'next/link';
import { RED } from '@/lib/theme';
import LogoutButton from '@/components/features/admin/LogoutButton';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          padding: '14px 28px',
          borderBottom: `2px solid ${RED}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>
          <Link href="/admin" style={{ textDecoration: 'none' }}>
            KINSCO ADMIN
          </Link>
          <Link href="/admin" style={{ textDecoration: 'none' }}>
            Events
          </Link>
          <Link href="/admin/menu" style={{ textDecoration: 'none' }}>
            Menu
          </Link>
          <Link href="/admin/sets" style={{ textDecoration: 'none' }}>
            Sets
          </Link>
        </div>
        <LogoutButton />
      </nav>
      <div>{children}</div>
    </div>
  );
}
