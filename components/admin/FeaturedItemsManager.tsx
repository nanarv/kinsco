'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

interface MenuItemOption {
  id: string;
  name: string;
}

interface FeaturedItem {
  id: string;
  note: string;
  menuItem: { id: string; name: string };
}

export default function FeaturedItemsManager({
  popUpId,
  featuredItems,
  allMenuItems,
}: {
  popUpId: string;
  featuredItems: FeaturedItem[];
  allMenuItems: MenuItemOption[];
}) {
  const router = useRouter();
  const available = allMenuItems.filter((m) => !featuredItems.some((f) => f.menuItem.id === m.id));
  const [menuItemId, setMenuItemId] = useState(available[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!menuItemId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/popups/${popUpId}/featured-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuItemId, note: note.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? 'Failed to add');
        return;
      }
      setNote('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    await fetch(`/api/admin/featured-items/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {featuredItems.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>No items featured yet.</div>}
        {featuredItems.map((f) => (
          <div
            key={f.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              borderBottom: `1px solid ${RED}`,
              paddingBottom: 8,
            }}
          >
            <div>
              <span style={{ fontWeight: 500 }}>{f.menuItem.name}</span>
              {f.note && <span style={{ opacity: 0.7 }}> — {f.note}</span>}
            </div>
            <button
              onClick={() => handleRemove(f.id)}
              style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {available.length > 0 && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>ITEM</label>
            <select
              value={menuItemId}
              onChange={(e) => setMenuItemId(e.target.value)}
              style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, cursor: 'pointer' }}
            >
              {available.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>NOTE</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Weekend only"
              style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, width: 220 }}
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
      )}
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </div>
  );
}
