'use client';

import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

export default function LogoutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        router.push('/admin/login');
        router.refresh();
      }}
      style={{
        border: `2px solid ${RED}`,
        background: 'transparent',
        color: RED,
        borderRadius: 100,
        padding: '8px 18px',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 1.2,
        cursor: 'pointer',
      }}
    >
      LOG OUT
    </button>
  );
}
