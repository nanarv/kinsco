'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';
import RichTextEditor from '@/components/features/admin/RichTextEditor';
import FeaturedSetsManager from '@/components/features/admin/FeaturedSetsManager';
import type { ResolvedSet } from '@/lib/sets';

interface MenuItemPreview {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imagePath: string | null;
}

interface SetOption {
  id: string;
  name: string;
}

interface FeaturedSet {
  id: string;
  set: { id: string; name: string };
}

interface PreorderCardEditorProps {
  popUp: { id: string; preorderIntro: string };
  choosePastriesItems: MenuItemPreview[];
  featuredSets: FeaturedSet[];
  resolvedSets: ResolvedSet[];
  allSets: SetOption[];
}

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const sectionHeadingStyle = { fontSize: 22, fontWeight: 500, letterSpacing: -0.3, margin: '0 0 14px' } as const;

// Choose Pastries is read-only here regardless of mode — it's the exact same
// PopUpFeaturedItem records the EventCardEditor above already manages (Choose
// Pastries and the Events card's "what's available" share one list), so editing it a
// second time here would just be a duplicate, conflicting control for the same data.
function ChoosePastriesPreview({ items }: { items: MenuItemPreview[] }) {
  return (
    <div style={{ border: `2px solid ${RED}` }}>
      {items.map((it, i) => (
        <div
          key={it.id}
          style={{
            display: 'grid',
            gridTemplateColumns: it.imagePath ? '100px 1fr 120px' : '1fr 120px',
            borderTop: i === 0 ? 'none' : `2px solid ${RED}`,
          }}
        >
          {it.imagePath && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', borderRight: `2px solid ${RED}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.imagePath} alt="" style={{ width: 60, height: 60, objectFit: 'contain' }} />
            </div>
          )}
          <div style={{ padding: '14px 18px', borderRight: `2px solid ${RED}`, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 500 }}>{it.name}</div>
            <div style={{ fontSize: 13, opacity: 0.8 }}>{it.description}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700 }}>{money(it.priceCents)}</div>
        </div>
      ))}
      {items.length === 0 && (
        <div style={{ padding: '16px 18px', fontSize: 14, opacity: 0.6 }}>
          No items featured yet — add them above under &quot;What&apos;s available.&quot;
        </div>
      )}
    </div>
  );
}

function SetsPreview({ sets }: { sets: ResolvedSet[] }) {
  return (
    <div style={{ border: `2px solid ${RED}` }}>
      {sets.map((s, i) => (
        <div key={s.id} style={{ padding: '14px 18px', borderTop: i === 0 ? 'none' : `2px solid ${RED}`, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 500 }}>{s.name}</div>
            <div style={{ fontSize: 13, opacity: 0.8 }}>{s.components.map((c) => `${c.quantity} × ${c.name}`).join(', ')}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, flex: 'none' }}>{money(s.priceCents)}</div>
        </div>
      ))}
      {sets.length === 0 && <div style={{ padding: '16px 18px', fontSize: 14, opacity: 0.6 }}>No sets featured yet.</div>}
    </div>
  );
}

export default function PreorderCardEditor({ popUp, choosePastriesItems, featuredSets, resolvedSets, allSets }: PreorderCardEditorProps) {
  const router = useRouter();
  const [intro, setIntro] = useState(popUp.preorderIntro);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div>
      <div style={{ border: `2px solid ${RED}`, borderRadius: 8, background: CREAM, padding: '30px 36px' }}>
        {mode === 'edit' ? (
          <RichTextEditor value={intro} onChange={setIntro} />
        ) : (
          <div style={{ fontSize: 18, lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: intro }} />
        )}

        <div style={{ marginTop: 32 }}>
          <h3 style={sectionHeadingStyle}>Choose pastries</h3>
          <ChoosePastriesPreview items={choosePastriesItems} />
        </div>

        <div style={{ marginTop: 32 }}>
          <h3 style={sectionHeadingStyle}>Sets</h3>
          {mode === 'edit' ? (
            <FeaturedSetsManager popUpId={popUp.id} featuredSets={featuredSets} allSets={allSets} />
          ) : (
            <SetsPreview sets={resolvedSets} />
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, marginTop: 12 }}>
        {error && <div style={{ fontSize: 13, color: RED }}>{error}</div>}
        <button
          onClick={mode === 'preview' ? () => setMode('edit') : handleSave}
          disabled={saving}
          style={{
            padding: '6px 14px',
            borderRadius: 100,
            border: `2px solid ${RED}`,
            background: RED,
            color: CREAM,
            fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            cursor: 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {mode === 'preview' ? 'EDIT' : saving ? 'SAVING...' : 'SAVE CHANGES'}
        </button>
      </div>
    </div>
  );
}
