import Link from 'next/link';
import { RED } from '@/lib/theme';
import LogoutButton from '@/components/features/admin/LogoutButton';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    // line-height is inherited, so this one value gives every admin page readable
    // leading in place of the site's tight display leading (see SITE_LINE_HEIGHT).
    <div style={{ lineHeight: 1.4 }}>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          // Vertical only, like every other page: the admin nav's rule now ends where the
          // content below it does instead of running past it into the gutter.
          padding: '14px 0',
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
          <Link href="/admin/audit" style={{ textDecoration: 'none' }}>
            Activity
          </Link>
        </div>
        <LogoutButton />
      </nav>
      <div>{children}</div>
    </div>
  );
}
