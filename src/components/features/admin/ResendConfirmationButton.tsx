'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

export default function ResendConfirmationButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleResend() {
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/resend-confirmation`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Could not send.');
        return;
      }
      // Re-renders the server component so the row flips to showing a sent timestamp.
      router.refresh();
    } catch {
      setError('Could not send.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleResend}
        disabled={sending}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          color: RED,
          fontSize: 12,
          textDecoration: 'underline',
          cursor: sending ? 'default' : 'pointer',
          opacity: sending ? 0.5 : 1,
        }}
      >
        {sending ? 'Sending...' : 'Resend'}
      </button>
      {error && <div style={{ fontSize: 11, color: RED, marginTop: 2 }}>{error}</div>}
    </div>
  );
}
