'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

interface MenuItemOption {
  id: string;
  name: string;
  priceCents: number;
}

interface SetItemData {
  id: string;
  quantity: number;
  menuItem: MenuItemOption;
}

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function SetManager({
  set,
  allMenuItems,
}: {
  set: { id: string; name: string; items: SetItemData[] };
  allMenuItems: MenuItemOption[];
}) {
  const router = useRouter();
  const [name, setName] = useState(set.name);
  const [savingName, setSavingName] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const available = allMenuItems.filter((m) => !set.items.some((i) => i.menuItem.id === m.id));
  const [menuItemId, setMenuItemId] = useState(available[0]?.id ?? '');
  const [quantity, setQuantity] = useState('1');
  const [addingItem, setAddingItem] = useState(false);

  const priceCents = set.items.reduce((sum, i) => sum + i.menuItem.priceCents * i.quantity, 0);

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.trim() === set.name) return;
    setSavingName(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sets/${set.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to rename');
        return;
      }
      router.refresh();
    } finally {
      setSavingName(false);
    }
  }

  async function handleDeleteSet() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sets/${set.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to delete');
        return;
      }
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!menuItemId) return;
    const qty = Math.max(1, Math.round(Number(quantity)) || 1);
    setAddingItem(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sets/${set.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuItemId, quantity: qty }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to add item');
        return;
      }
      setQuantity('1');
      router.refresh();
    } finally {
      setAddingItem(false);
    }
  }

  async function handleRemoveItem(id: string) {
    await fetch(`/api/admin/set-items/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div style={{ border: `2px solid ${RED}`, padding: '20px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <form onSubmit={handleRenameSubmit} style={{ display: 'flex', gap: 12, alignItems: 'end', flex: 1, minWidth: 240 }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>SET NAME</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 20,
                fontWeight: 500,
                color: RED,
                padding: '0 0 6px',
                borderBottom: `2px solid ${RED}`,
              }}
            />
          </div>
          {name.trim() !== set.name && (
            <button
              type="submit"
              disabled={savingName}
              style={{
                padding: '9px 18px',
                borderRadius: 100,
                border: `2px solid ${RED}`,
                background: RED,
                color: CREAM,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1.2,
                cursor: 'pointer',
                opacity: savingName ? 0.6 : 1,
                whiteSpace: 'nowrap',
              }}
            >
              SAVE NAME
            </button>
          )}
        </form>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{money(priceCents)}</span>
          <button
            onClick={handleDeleteSet}
            disabled={deleting}
            style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Delete set
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 18 }}>
        {set.items.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>No items in this set yet.</div>}
        {set.items.map((i) => (
          <div
            key={i.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              borderBottom: `1px solid ${RED}`,
              paddingBottom: 8,
            }}
          >
            <span>
              {i.quantity} × {i.menuItem.name}
            </span>
            <button
              onClick={() => handleRemoveItem(i.id)}
              style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {available.length > 0 && (
        <form onSubmit={handleAddItem} style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap', marginTop: 16 }}>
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
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>QTY</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, width: 60 }}
            />
          </div>
          <button
            type="submit"
            disabled={addingItem}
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
              opacity: addingItem ? 0.6 : 1,
            }}
          >
            ADD ITEM
          </button>
        </form>
      )}
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </div>
  );
}
