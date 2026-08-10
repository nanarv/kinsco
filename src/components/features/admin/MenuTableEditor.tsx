'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, RED_40, CREAM, FONT_FAMILY } from '@/lib/theme';
import { ItemTable } from '@/components/features/preorder/preorderElements';
import {
  COMPACT_IMAGE_COL_PX,
  COMPACT_THUMB_PX,
  DELETE_GUTTER_PX,
  compactRowStyle,
  compactImageCellStyle,
  compactContentCellStyle,
  compactTrailingCellStyle,
  bareInputStyle,
  IconX,
  IconPlus,
  RowDeleteButton,
  TableBar,
} from '@/components/features/admin/adminTable';

export interface MenuItemRecord {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imagePath: string | null;
  isActive: boolean;
}

// A row being edited. `id` is null for rows added in this session (POST on save).
interface Draft {
  key: string;
  id: string | null;
  name: string;
  description: string;
  price: string; // dollars, as typed
  imagePath: string | null;
  isActive: boolean;
}

function toDraft(item: MenuItemRecord): Draft {
  return {
    key: item.id,
    id: item.id,
    name: item.name,
    description: item.description,
    price: (item.priceCents / 100).toFixed(2),
    imagePath: item.imagePath,
    isActive: item.isActive,
  };
}

const nameInputStyle = { ...bareInputStyle, fontSize: 17, fontWeight: 500, letterSpacing: -0.3 } as const;
const descInputStyle = { ...bareInputStyle, fontSize: 13, lineHeight: 1.35 } as const;
const priceInputStyle = { ...bareInputStyle, fontSize: 13, fontWeight: 700, letterSpacing: 0.5, width: 62 } as const;

/** The photo cell: the real image, or a faint dashed "+" that uploads one. */
function PhotoCell({ value, onChange, label }: { value: string | null; onChange: (url: string | null) => void; label: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/admin/menu-items/upload', { method: 'POST', body });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        window.alert(data?.error ?? 'Upload failed');
        return;
      }
      onChange(data.url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={compactImageCellStyle}>
      <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
      {value ? (
        <div style={{ position: 'relative' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" style={{ width: COMPACT_THUMB_PX, height: COMPACT_THUMB_PX, objectFit: 'contain', display: 'block' }} />
          <button
            onClick={() => onChange(null)}
            title="Remove photo"
            aria-label={`Remove photo for ${label}`}
            style={{
              position: 'absolute',
              top: -7,
              right: -9,
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: `1.5px solid ${RED_40}`,
              background: CREAM,
              color: RED,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <IconX size={10} />
          </button>
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          title="Add a photo"
          aria-label={`Add a photo for ${label}`}
          style={{
            width: COMPACT_THUMB_PX,
            height: COMPACT_THUMB_PX,
            border: `2px dashed ${RED_40}`,
            borderRadius: 8,
            background: 'transparent',
            color: RED_40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: busy ? 'default' : 'pointer',
            padding: 0,
          }}
        >
          {busy ? (
            <span style={{ fontSize: 10, fontFamily: FONT_FAMILY, letterSpacing: 1 }}>…</span>
          ) : (
            <IconPlus size={20} />
          )}
        </button>
      )}
    </div>
  );
}

export default function MenuTableEditor({ items }: { items: MenuItemRecord[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>(() => items.map(toDraft));
  const [baseline, setBaseline] = useState(() => JSON.stringify(items.map(toDraft)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Two-step inline confirm rather than window.confirm — deleting is destructive, but
  // a native modal blocks the page and is easy to dismiss by reflex.
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const dirty = JSON.stringify(drafts) !== baseline;

  function update(key: string, patch: Partial<Draft>) {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  }

  async function removeRow(d: Draft) {
    setError(null);

    // A row that was never saved only exists in local state.
    if (d.id === null) {
      setDrafts((prev) => {
        const next = prev.filter((row) => row.key !== d.key);
        setBaseline((base) => (JSON.parse(base).length === next.length ? JSON.stringify(next) : base));
        return next;
      });
      return;
    }

    setDeletingKey(d.key);
    try {
      const res = await fetch(`/api/admin/menu-items/${d.id}`, { method: 'DELETE' });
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

  function addRow() {
    setDrafts((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        id: null,
        name: '',
        description: '',
        price: '',
        // Items start with no photo — the dashed + cell is how one gets added.
        imagePath: null,
        isActive: true,
      },
    ]);
  }

  async function handleSave() {
    setError(null);

    const cleaned = drafts.map((d) => ({ ...d, name: d.name.trim(), description: d.description.trim() }));
    const invalid = cleaned.find((d) => !d.name || !(Math.round(Number(d.price) * 100) > 0));
    if (invalid) {
      setError('Every row needs a name and a price above $0.');
      return;
    }

    setSaving(true);
    try {
      const original = new Map(items.map((i) => [i.id, i]));
      for (const d of cleaned) {
        const payload = {
          name: d.name,
          description: d.description,
          priceCents: Math.round(Number(d.price) * 100),
          imagePath: d.imagePath ?? '',
          isActive: d.isActive,
        };

        if (d.id === null) {
          const res = await fetch('/api/admin/menu-items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            setError(data?.error ?? `Could not create "${d.name}"`);
            return;
          }
          continue;
        }

        // Only send rows that actually changed.
        const before = original.get(d.id);
        const unchanged =
          before &&
          before.name === payload.name &&
          before.description === payload.description &&
          before.priceCents === payload.priceCents &&
          (before.imagePath ?? '') === payload.imagePath &&
          before.isActive === payload.isActive;
        if (unchanged) continue;

        const res = await fetch(`/api/admin/menu-items/${d.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setError(data?.error ?? `Could not save "${d.name}"`);
          return;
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
    // Right padding reserves the gutter the delete controls sit in, outside the table.
    <div style={{ paddingRight: DELETE_GUTTER_PX }}>
      <ItemTable>
        {drafts.map((d, i) => (
          <div key={d.key} style={{ ...compactRowStyle(`${COMPACT_IMAGE_COL_PX}px 1fr 96px`, i === 0), opacity: d.isActive ? 1 : 0.55 }}>
            <PhotoCell value={d.imagePath} onChange={(url) => update(d.key, { imagePath: url })} label={d.name || 'new item'} />

            <div style={compactContentCellStyle}>
              <input
                value={d.name}
                onChange={(e) => update(d.key, { name: e.target.value })}
                placeholder="Item name"
                aria-label="Item name"
                style={nameInputStyle}
              />
              <input
                value={d.description}
                onChange={(e) => update(d.key, { description: e.target.value })}
                placeholder="Short description"
                aria-label="Description"
                style={descInputStyle}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={d.price}
                  onChange={(e) => update(d.key, { price: e.target.value })}
                  placeholder="0.00"
                  aria-label="Price in dollars"
                  style={priceInputStyle}
                />
              </div>
            </div>

            <div style={compactTrailingCellStyle}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, letterSpacing: 0.6, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={d.isActive}
                  onChange={(e) => update(d.key, { isActive: e.target.checked })}
                  style={{ width: 12, height: 12, margin: 0, accentColor: RED, cursor: 'pointer' }}
                />
                Active
              </label>
            </div>

            <RowDeleteButton onDelete={() => removeRow(d)} label={d.name} busy={deletingKey === d.key} />
          </div>
        ))}

        {/* Add + save live inside the table so the whole thing reads as one object. */}
        <TableBar onClick={addRow}>+ ADD MENU ITEM</TableBar>
        <TableBar onClick={handleSave} disabled={!dirty || saving} emphasis={dirty}>
          {saving ? 'SAVING...' : dirty ? 'SAVE CHANGES' : 'NO CHANGES TO SAVE'}
        </TableBar>
      </ItemTable>

      {error && <div style={{ fontSize: 13, color: RED, marginTop: 10 }}>{error}</div>}
    </div>
  );
}
