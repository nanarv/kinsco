'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, RED_16, CREAM, FONT_FAMILY, SITE_LINE_HEIGHT } from '@/lib/theme';
import RichTextEditor from '@/components/features/admin/RichTextEditor';
import FeaturedSetsManager from '@/components/features/admin/FeaturedSetsManager';
import {
  ItemTable,
  PastryRow,
  SetRow,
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

interface PreorderCardEditorProps {
  popUp: { id: string; preorderIntro: string };
  orderableItems: OrderableItem[];
  allMenuItems: MenuItemOption[];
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

export default function PreorderCardEditor({
  popUp,
  orderableItems,
  allMenuItems,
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
      <div style={{ border: `2px solid ${RED}`, borderRadius: 8, background: CREAM, padding: '30px 36px', lineHeight: SITE_LINE_HEIGHT }}>
        {editing ? (
          <RichTextEditor value={intro} onChange={setIntro} />
        ) : (
          <div className="rich-text" style={{ fontSize: 18, lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: intro }} />
        )}

        <div style={{ marginTop: 36 }}>
          <h3 style={{ ...sectionHeadingStyle, marginBottom: 16 }}>Your Order</h3>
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
