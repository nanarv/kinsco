'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

export default function DeletePopUpButton({ popUpId, popUpName }: { popUpId: string; popUpName: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault(); // the row itself is a Link to the edit page
    e.stopPropagation();
    if (!window.confirm(`Delete "${popUpName}"? This cannot be undone.`)) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/popups/${popUpId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? 'Could not delete this event.');
        return;
      }
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={deleting}
      aria-label={`Delete ${popUpName}`}
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        border: `2px solid ${RED}`,
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        cursor: deleting ? 'not-allowed' : 'pointer',
        opacity: deleting ? 0.5 : 1,
        flex: 'none',
      }}
    >
      <svg width={11} height={11} viewBox="0 0 11 11" fill="none" aria-hidden="true">
        <path d="M1 1L10 10M10 1L1 10" stroke={RED} strokeWidth={1.6} strokeLinecap="round" />
      </svg>
    </button>
  );
}
