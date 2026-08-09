'use client';

import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();

  async function handleCancel() {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELED' }),
    });
    router.refresh();
  }

  return (
    <button
      onClick={handleCancel}
      style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
    >
      Cancel
    </button>
  );
}
