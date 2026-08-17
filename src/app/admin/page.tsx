import Link from 'next/link';
import { RED } from '@/lib/theme';

export default function AdminDashboardPage() {
  return (
    <div style={{ padding: '28px 0' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>Admin</h1>
      <p style={{ marginTop: 16, fontSize: 15 }}>
        Events, menus, and orders are now managed at{' '}
        <a href="https://preorder.kinscocafe.com/admin" style={{ color: RED }}>
          preorder.kinscocafe.com/admin
        </a>{' '}
        — this site no longer has its own copy of that.
      </p>
      <p style={{ marginTop: 8, fontSize: 15 }}>
        <Link href="/admin/audit" style={{ color: RED }}>
          View activity log &rarr;
        </Link>
      </p>
    </div>
  );
}
