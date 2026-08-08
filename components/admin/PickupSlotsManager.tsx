'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

interface Slot {
  id: string;
  label: string;
}

export default function PickupSlotsManager({ popUpId, slots }: { popUpId: string; slots: Slot[] }) {
  const router = useRouter();
  const [newLabel, setNewLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/popups/${popUpId}/pickup-slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: newLabel.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to add');
        return;
      }
      setNewLabel('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    const res = await fetch(`/api/admin/pickup-slots/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? 'Failed to remove');
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {slots.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>No pickup slots yet.</div>}
        {slots.map((slot) => (
          <div
            key={slot.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              borderBottom: `1px solid ${RED}`,
              paddingBottom: 8,
            }}
          >
            <span>{slot.label}</span>
            <button
              onClick={() => handleRemove(slot.id)}
              style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 12, alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>
            NEW SLOT LABEL
          </label>
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="e.g. 10:00 AM – 12:00 PM"
            style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, width: 240 }}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '10px 20px',
            borderRadius: 100,
            border: `2px solid ${RED}`,
            background: RED,
            color: CREAM,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            cursor: 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          ADD
        </button>
      </form>
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </div>
  );
}
