'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

export default function SeedButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/seed', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.error === 'string' ? data.error : 'Seed failed');
        return;
      }
      router.refresh();
    } catch {
      setError('Seed failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: '16px 0' }}>
      <button
        onClick={handleClick}
        disabled={loading}
        style={{
          padding: '10px 22px',
          borderRadius: 100,
          border: `2px solid ${RED}`,
          background: RED,
          color: CREAM,
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 1.2,
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? 'SEEDING...' : 'SEED SAMPLE DATA'}
      </button>
      {error && <div style={{ fontSize: 13, color: RED, marginTop: 10 }}>{error}</div>}
    </div>
  );
}
