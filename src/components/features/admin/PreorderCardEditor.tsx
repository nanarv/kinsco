'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, RED_16, CREAM, FONT_FAMILY } from '@/lib/theme';
import RichTextEditor from '@/components/features/admin/RichTextEditor';
import FeaturedSetsManager from '@/components/features/admin/FeaturedSetsManager';
import {
  ItemTable,
  PastryRow,
  SetRow,
  PickupPillRow,
  pickupPillStyle,
  sectionHeadingStyle,
  type PastryRowItem,
} from '@/components/features/preorder/preorderElements';
import type { ResolvedSet } from '@/lib/sets';

interface OrderableItem {
  id: string; // PopUpOrderableItem row id (what we delete)
  menuItem: PastryRowItem;
}

interface MenuItemOption {
  id: string;
  name: string;
}

interface PickupSlot {
  id: string;
  label: string;
}

interface PreorderCardEditorProps {
  popUp: { id: string; preorderIntro: string };
  orderableItems: OrderableItem[];
  allMenuItems: MenuItemOption[];
  pickupSlots: PickupSlot[];
  featuredSets: { id: string; set: { id: string; name: string } }[];
  resolvedSets: ResolvedSet[];
  allSets: MenuItemOption[];
}

// Small, quiet controls — the point of this editor is that the page itself is the UI,
// so the editing affordances stay out of the way of the real elements.
const ghostButtonStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  color: RED,
  fontFamily: FONT_FAMILY,
  fontSize: 12,
  textDecoration: 'underline',
  cursor: 'pointer',
} as const;

const pillButtonStyle = {
  padding: '7px 14px',
  borderRadius: 100,
  border: `2px solid ${RED}`,
  background: RED,
  color: CREAM,
  fontFamily: FONT_FAMILY,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 1.1,
  cursor: 'pointer',
  flex: 'none',
} as const;

const bareInputStyle = {
  border: `1.5px solid ${RED_16}`,
  borderRadius: 6,
  padding: '7px 10px',
  outline: 'none',
  background: 'transparent',
  color: RED,
  fontFamily: FONT_FAMILY,
  fontSize: 14,
} as const;

const selectStyle = { ...bareInputStyle, cursor: 'pointer' } as const;

/** Inline add/edit/remove for the pickup windows, rendered as the real pills. */
function PickupSlotsEditor({ popUpId, slots }: { popUpId: string; slots: PickupSlot[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function call(url: string, init: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, init);
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Something went wrong');
        return false;
      }
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  }

  const json = (body: unknown): RequestInit => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  return (
    <div>
      <PickupPillRow>
        {slots.map((s) =>
          editingId === s.id ? (
            <input
              key={s.id}
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onBlur={async () => {
                if (draft.trim() && draft.trim() !== s.label) {
                  await call(`/api/admin/pickup-slots/${s.id}`, { ...json({ label: draft.trim() }), method: 'PATCH' });
                }
                setEditingId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
                if (e.key === 'Escape') setEditingId(null);
              }}
              style={{ ...pickupPillStyle(false), cursor: 'text' }}
            />
          ) : (
            <span key={s.id} style={{ ...pickupPillStyle(false), position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <button
                onClick={() => {
                  setDraft(s.label);
                  setEditingId(s.id);
                }}
                title="Rename this window"
                style={{ ...ghostButtonStyle, fontSize: 15, textDecoration: 'none', flex: 1 }}
              >
                {s.label}
              </button>
              <button onClick={() => call(`/api/admin/pickup-slots/${s.id}`, { method: 'DELETE' })} title="Remove" style={{ ...ghostButtonStyle, textDecoration: 'none', fontSize: 15, opacity: 0.55 }}>
                ×
              </button>
            </span>
          ),
        )}
      </PickupPillRow>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!newLabel.trim()) return;
          if (await call(`/api/admin/popups/${popUpId}/pickup-slots`, json({ label: newLabel.trim() }))) setNewLabel('');
        }}
        style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}
      >
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="e.g. 10:00 AM – 12:00 PM"
          style={{ ...bareInputStyle, width: 240 }}
        />
        <button type="submit" disabled={busy} style={{ ...pillButtonStyle, opacity: busy ? 0.6 : 1 }}>
          ADD WINDOW
        </button>
      </form>
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </div>
  );
}

export default function PreorderCardEditor({
  popUp,
  orderableItems,
  allMenuItems,
  pickupSlots,
  featuredSets,
  resolvedSets,
  allSets,
}: PreorderCardEditorProps) {
  const router = useRouter();
  const [intro, setIntro] = useState(popUp.preorderIntro);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const available = allMenuItems.filter((m) => !orderableItems.some((o) => o.menuItem.id === m.id));
  const [addId, setAddId] = useState('');
  const [addingItem, setAddingItem] = useState(false);

  const editing = mode === 'edit';

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/popups/${popUp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preorderIntro: intro }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? 'Save failed');
        return;
      }
      router.refresh();
      setMode('preview');
    } finally {
      setSaving(false);
    }
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const menuItemId = addId || available[0]?.id;
    if (!menuItemId) return;
    setAddingItem(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/popups/${popUp.id}/orderable-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuItemId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to add item');
        return;
      }
      setAddId('');
      router.refresh();
    } finally {
      setAddingItem(false);
    }
  }

  async function removeItem(id: string) {
    await fetch(`/api/admin/orderable-items/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div>
      <div style={{ border: `2px solid ${RED}`, borderRadius: 8, background: CREAM, padding: '30px 36px' }}>
        {editing ? (
          <RichTextEditor value={intro} onChange={setIntro} />
        ) : (
          <div className="rich-text" style={{ fontSize: 18, lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: intro }} />
        )}

        <div style={{ marginTop: 36 }}>
          <h3 style={{ ...sectionHeadingStyle, marginBottom: 16 }}>Pickup window</h3>
          {editing ? (
            <PickupSlotsEditor popUpId={popUp.id} slots={pickupSlots} />
          ) : (
            <PickupPillRow>
              {pickupSlots.map((s) => (
                <span key={s.id} style={pickupPillStyle(false)}>
                  {s.label}
                </span>
              ))}
              {pickupSlots.length === 0 && <div style={{ fontSize: 15, opacity: 0.7 }}>No pickup windows set yet.</div>}
            </PickupPillRow>
          )}
        </div>

        <div style={{ marginTop: 36 }}>
          <h3 style={{ ...sectionHeadingStyle, marginBottom: 16 }}>Choose pastries</h3>
          <ItemTable>
            {orderableItems.map((o, i) => (
              <PastryRow
                key={o.id}
                item={o.menuItem}
                index={i}
                trailingWidth={editing ? 120 : 210}
                trailing={
                  editing ? (
                    <button onClick={() => removeItem(o.id)} style={ghostButtonStyle}>
                      Remove
                    </button>
                  ) : null
                }
              />
            ))}
            {orderableItems.length === 0 && (
              <div style={{ padding: '18px 20px', fontSize: 15, opacity: 0.7 }}>No pastries orderable for this event yet.</div>
            )}
          </ItemTable>

          {editing && available.length > 0 && (
            <form onSubmit={addItem} style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
              <select value={addId || available[0]?.id} onChange={(e) => setAddId(e.target.value)} style={{ ...selectStyle, minWidth: 260 }}>
                {available.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={addingItem} style={{ ...pillButtonStyle, opacity: addingItem ? 0.6 : 1 }}>
                ADD PASTRY
              </button>
            </form>
          )}
        </div>

        <div style={{ marginTop: 36 }}>
          <h3 style={{ ...sectionHeadingStyle, marginBottom: 16 }}>Sets</h3>
          {editing ? (
            <FeaturedSetsManager popUpId={popUp.id} featuredSets={featuredSets} allSets={allSets} />
          ) : (
            <ItemTable>
              {resolvedSets.map((s, i) => (
                <SetRow
                  key={s.id}
                  name={s.name}
                  componentsLabel={s.components.map((c) => `${c.quantity} × ${c.name}`).join(', ')}
                  priceCents={s.priceCents}
                  index={i}
                  trailing={null}
                />
              ))}
              {resolvedSets.length === 0 && <div style={{ padding: '18px 20px', fontSize: 15, opacity: 0.7 }}>No sets for this event.</div>}
            </ItemTable>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, marginTop: 12 }}>
        {error && <div style={{ fontSize: 13, color: RED }}>{error}</div>}
        <button
          onClick={editing ? handleSave : () => setMode('edit')}
          disabled={saving}
          style={{
            padding: '6px 14px',
            borderRadius: 100,
            border: `2px solid ${RED}`,
            background: RED,
            color: CREAM,
            fontFamily: FONT_FAMILY,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            cursor: 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {!editing ? 'EDIT' : saving ? 'SAVING...' : 'SAVE CHANGES'}
        </button>
      </div>
    </div>
  );
}
