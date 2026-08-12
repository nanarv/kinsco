'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

/** Only rendered for a signed-in admin (see GalleryGrid) — the endpoint behind it is
 * session-guarded either way, so this is purely the control, not the permission. */
export default function RemoveCookieButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setFailed(false);
    const res = await fetch(`/api/admin/gallery/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      setFailed(true);
      setConfirming(false);
      return;
    }
    startTransition(() => router.refresh());
  }

  const label = failed ? 'Failed — retry' : pending ? 'Removing…' : confirming ? 'Sure?' : 'Remove';

  return (
    <button
      onClick={() => (confirming ? remove() : setConfirming(true))}
      onBlur={() => setConfirming(false)}
      disabled={pending}
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        color: RED,
        font: 'inherit',
        letterSpacing: 'inherit',
        textTransform: 'inherit',
        textDecoration: 'underline',
        cursor: pending ? 'default' : 'pointer',
      }}
    >
      {label}
    </button>
  );
}
