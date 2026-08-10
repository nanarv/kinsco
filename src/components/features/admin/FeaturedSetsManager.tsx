'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

interface SetOption {
  id: string;
  name: string;
}

interface FeaturedSet {
  id: string;
  set: { id: string; name: string };
}

export default function FeaturedSetsManager({
  popUpId,
  featuredSets,
  allSets,
}: {
  popUpId: string;
  featuredSets: FeaturedSet[];
  allSets: SetOption[];
}) {
  const router = useRouter();
  const available = allSets.filter((s) => !featuredSets.some((f) => f.set.id === s.id));
  const [setId, setSetId] = useState(available[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!setId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/popups/${popUpId}/featured-sets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? 'Failed to add');
        return;
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    await fetch(`/api/admin/featured-sets/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {featuredSets.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>No sets featured yet.</div>}
        {featuredSets.map((f) => (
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
            <span style={{ fontWeight: 500 }}>{f.set.name}</span>
            <button
              onClick={() => handleRemove(f.id)}
              style={{ background: 'none', border: 'none', color: RED, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {available.length > 0 ? (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>SET</label>
            <select
              value={setId}
              onChange={(e) => setSetId(e.target.value)}
              style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, cursor: 'pointer' }}
            >
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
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
      ) : (
        allSets.length === 0 && (
          <div style={{ fontSize: 13, opacity: 0.6 }}>
            No sets exist yet — create one on the Sets page first.
          </div>
        )
      )}
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </div>
  );
}
