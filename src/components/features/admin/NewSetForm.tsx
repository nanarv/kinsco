'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

export default function NewSetForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Failed to create set');
        return;
      }
      setName('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'end' }}>
      <div>
        <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 }}>SET NAME</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kinsco Best Sellers"
          style={{ borderBottom: `2px solid ${RED}`, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, padding: '0 0 6px', color: RED, width: 260 }}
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
        CREATE SET
      </button>
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 8 }}>{error}</div>}
    </form>
  );
}
