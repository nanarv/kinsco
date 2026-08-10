'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, RED_16, FONT_FAMILY } from '@/lib/theme';
import { ItemTable } from '@/components/features/preorder/preorderElements';
import {
  compactRowStyle,
  compactContentCellStyle,
  compactTrailingCellStyle,
  bareInputStyle,
  smallControlStyle,
  IconX,
  RowDeleteButton,
  TableBar,
  DELETE_GUTTER_PX,
} from '@/components/features/admin/adminTable';

interface MenuItemOption {
  id: string;
  name: string;
}

export interface SetRecord {
  id: string;
  name: string;
  priceCents: number;
  items: { id: string; quantity: number; menuItem: MenuItemOption }[];
}

interface DraftItem {
  menuItemId: string;
  name: string;
  quantity: number;
}

// Everything about a set — name, price, and contents — is edited locally and written
// on save. That's what lets a brand-new set take items straight away, before it has a
// database id.
interface Draft {
  key: string;
  id: string | null;
  name: string;
  price: string;
  items: DraftItem[];
}

function toDraft(s: SetRecord): Draft {
  return {
    key: s.id,
    id: s.id,
    name: s.name,
    price: (s.priceCents / 100).toFixed(2),
    items: s.items.map((i) => ({ menuItemId: i.menuItem.id, name: i.menuItem.name, quantity: i.quantity })),
  };
}

const nameInputStyle = { ...bareInputStyle, fontSize: 17, fontWeight: 500, letterSpacing: -0.3 } as const;
const priceInputStyle = { ...bareInputStyle, fontSize: 13, fontWeight: 700, letterSpacing: 0.5, width: 62 } as const;

export default function SetsTableEditor({ sets, allMenuItems }: { sets: SetRecord[]; allMenuItems: MenuItemOption[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>(() => sets.map(toDraft));
  const [baseline, setBaseline] = useState(() => JSON.stringify(sets.map(toDraft)));
  const [saving, setSaving] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dirty = JSON.stringify(drafts) !== baseline;

  function update(key: string, patch: Partial<Draft>) {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  }

  function addRow() {
    setDrafts((prev) => [...prev, { key: `new-${Date.now()}-${prev.length}`, id: null, name: '', price: '', items: [] }]);
  }

  function addItem(key: string, menuItemId: string, quantity: number) {
    const option = allMenuItems.find((m) => m.id === menuItemId);
    if (!option) return;
    setDrafts((prev) =>
      prev.map((d) =>
        d.key === key && !d.items.some((i) => i.menuItemId === menuItemId)
          ? { ...d, items: [...d.items, { menuItemId, name: option.name, quantity }] }
          : d,
      ),
    );
  }

  function removeItem(key: string, menuItemId: string) {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, items: d.items.filter((i) => i.menuItemId !== menuItemId) } : d)));
  }

  function setItemQuantity(key: string, menuItemId: string, quantity: number) {
    setDrafts((prev) =>
      prev.map((d) =>
        d.key === key ? { ...d, items: d.items.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity } : i)) } : d,
      ),
    );
  }

  async function removeRow(d: Draft) {
    setError(null);
    if (d.id === null) {
      const next = drafts.filter((row) => row.key !== d.key);
      setDrafts(next);
      if (JSON.parse(baseline).length === next.length) setBaseline(JSON.stringify(next));
      return;
    }
    setDeletingKey(d.key);
    try {
      const res = await fetch(`/api/admin/sets/${d.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Could not delete "${d.name}"`);
        return;
      }
      const next = drafts.filter((row) => row.key !== d.key);
      setDrafts(next);
      setBaseline(JSON.stringify(next));
      router.refresh();
    } finally {
      setDeletingKey(null);
    }
  }

  async function handleSave() {
    setError(null);
    const cleaned = drafts.map((d) => ({ ...d, name: d.name.trim() }));
    if (cleaned.some((d) => !d.name)) {
      setError('Every set needs a name.');
      return;
    }

    setSaving(true);
    try {
      const original = new Map(sets.map((s) => [s.id, s]));

      for (const d of cleaned) {
        const priceCents = Math.round(Number(d.price || 0) * 100);
        if (!Number.isInteger(priceCents) || priceCents < 0) {
          setError(`"${d.name}" needs a valid price.`);
          return;
        }

        let setId = d.id;
        const before = setId ? original.get(setId) : undefined;

        if (setId === null) {
          const res = await fetch('/api/admin/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: d.name, priceCents }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.id) {
            setError(data?.error ?? `Could not create "${d.name}"`);
            return;
          }
          setId = data.id as string;
        } else if (before && (before.name !== d.name || before.priceCents !== priceCents)) {
          const res = await fetch(`/api/admin/sets/${setId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: d.name, priceCents }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            setError(data?.error ?? `Could not save "${d.name}"`);
            return;
          }
        }

        const beforeItems = JSON.stringify(
          (before?.items ?? []).map((i) => ({ menuItemId: i.menuItem.id, quantity: i.quantity })),
        );
        const nextItems = d.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity }));
        if (d.id === null || beforeItems !== JSON.stringify(nextItems)) {
          const res = await fetch(`/api/admin/sets/${setId}/items`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: nextItems }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            setError(data?.error ?? `Could not save the items in "${d.name}"`);
            return;
          }
        }
      }

      setBaseline(JSON.stringify(cleaned));
      setDrafts(cleaned);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ paddingRight: DELETE_GUTTER_PX }}>
      <ItemTable>
        {drafts.map((d, i) => {
          const available = allMenuItems.filter((m) => !d.items.some((it) => it.menuItemId === m.id));
          return (
            <div key={d.key} style={compactRowStyle('1fr 96px', i === 0)}>
              <div style={compactContentCellStyle}>
                <input
                  value={d.name}
                  onChange={(e) => update(d.key, { name: e.target.value })}
                  placeholder="Set name"
                  aria-label="Set name"
                  style={nameInputStyle}
                />

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 }}>
                  {d.items.map((it) => (
                    <span
                      key={it.menuItemId}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: `1.5px solid ${RED_16}`, borderRadius: 100, padding: '2px 4px 2px 8px', fontSize: 12 }}
                    >
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => setItemQuantity(d.key, it.menuItemId, Math.max(1, Number(e.target.value) || 1))}
                        aria-label={`Quantity of ${it.name}`}
                        style={{ ...bareInputStyle, width: 26, fontSize: 12, textAlign: 'right', borderBottom: 'none', padding: 0 }}
                      />
                      × {it.name}
                      <button
                        onClick={() => removeItem(d.key, it.menuItemId)}
                        aria-label={`Remove ${it.name} from ${d.name || 'this set'}`}
                        title="Remove from set"
                        style={{ background: 'none', border: 'none', padding: 2, color: RED, opacity: 0.5, cursor: 'pointer', display: 'flex' }}
                      >
                        <IconX size={10} />
                      </button>
                    </span>
                  ))}

                  {available.length > 0 && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const menuItemId = (form.elements.namedItem('menuItemId') as HTMLSelectElement).value;
                        const quantity = Math.max(1, Number((form.elements.namedItem('quantity') as HTMLInputElement).value) || 1);
                        addItem(d.key, menuItemId, quantity);
                        form.reset();
                      }}
                      style={{ display: 'flex', gap: 4, alignItems: 'center' }}
                    >
                      <input name="quantity" type="number" min="1" defaultValue="1" aria-label="Quantity" style={{ ...smallControlStyle, width: 44, padding: '2px 6px' }} />
                      <select name="menuItemId" aria-label="Item to add" style={{ ...smallControlStyle, cursor: 'pointer', maxWidth: 200, padding: '2px 6px' }}>
                        {available.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" title="Add to set" aria-label={`Add item to ${d.name || 'this set'}`} style={{ ...smallControlStyle, padding: '2px 8px', cursor: 'pointer', fontWeight: 700 }}>
                        +
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div style={compactTrailingCellStyle}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={d.price}
                    onChange={(e) => update(d.key, { price: e.target.value })}
                    placeholder="0.00"
                    aria-label="Set price in dollars"
                    style={priceInputStyle}
                  />
                </span>
              </div>

              <RowDeleteButton onDelete={() => removeRow(d)} label={d.name} busy={deletingKey === d.key} />
            </div>
          );
        })}

        <TableBar onClick={addRow}>+ ADD SET</TableBar>
        <TableBar onClick={handleSave} disabled={!dirty || saving} emphasis={dirty}>
          {saving ? 'SAVING...' : dirty ? 'SAVE CHANGES' : 'NO CHANGES TO SAVE'}
        </TableBar>
      </ItemTable>

      {error && <div style={{ fontSize: 13, color: RED, fontFamily: FONT_FAMILY, marginTop: 10 }}>{error}</div>}
    </div>
  );
}
