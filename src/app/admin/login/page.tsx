'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Login failed');
        return;
      }
      router.push('/admin');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 0',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: 360,
          border: `2px solid ${RED}`,
          padding: '34px 30px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>Admin</h1>
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.4, marginBottom: 6 }}>
            PASSWORD
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            style={{
              width: '100%',
              border: 'none',
              borderBottom: `2px solid ${RED}`,
              outline: 'none',
              background: 'transparent',
              fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
              fontSize: 18,
              fontWeight: 500,
              color: RED,
              padding: '0 0 8px',
            }}
          />
        </div>
        {error && <div style={{ fontSize: 13, color: RED }}>{error}</div>}
        <button
          type="submit"
          disabled={loading || !password}
          style={{
            padding: '13px 26px',
            borderRadius: 100,
            border: `3px solid ${RED}`,
            background: password ? RED : 'transparent',
            color: password ? CREAM : RED,
            fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 1.4,
            cursor: password ? 'pointer' : 'not-allowed',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'LOGGING IN...' : 'LOG IN'}
        </button>
      </form>
    </div>
  );
}
