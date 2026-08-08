import Link from 'next/link';
import { RED } from '@/lib/theme';
import LogoutButton from '@/components/admin/LogoutButton';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          padding: '18px 44px',
          borderBottom: `2px solid ${RED}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>
          <Link href="/admin" style={{ textDecoration: 'none' }}>
            KINSCO ADMIN
          </Link>
          <Link href="/admin" style={{ textDecoration: 'none' }}>
            Pop-ups
          </Link>
          <Link href="/admin/menu" style={{ textDecoration: 'none' }}>
            Menu
          </Link>
        </div>
        <LogoutButton />
      </nav>
      <div>{children}</div>
    </div>
  );
}
