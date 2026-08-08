'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';
import { PRODUCT_PHOTOS } from '@/lib/productPhotos';

interface MenuItemFormProps {
  item?: {
    id: string;
    name: string;
    description: string;
    priceCents: number;
    imagePath: string;
    isActive: boolean;
  };
  onDone?: () => void;
}

const inputStyle = {
  width: '100%',
  border: 'none',
  outline: 'none',
  background: 'transparent',
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  fontSize: 16,
  fontWeight: 500,
  color: RED,
  padding: '0 0 6px',
  borderBottom: `2px solid ${RED}`,
} as const;

const labelStyle = { display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, marginBottom: 5 } as const;

export default function MenuItemForm({ item, onDone }: MenuItemFormProps) {
  const router = useRouter();
  const [name, setName] = useState(item?.name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [price, setPrice] = useState(item ? (item.priceCents / 100).toFixed(2) : '');
  const [imagePath, setImagePath] = useState(item?.imagePath ?? PRODUCT_PHOTOS[0]);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const priceCents = Math.round(Number(price) * 100);
    const payload = { name: name.trim(), description: description.trim(), imagePath, priceCents, isActive };

    const url = item ? `/api/admin/menu-items/${item.id}` : '/api/admin/menu-items';
    const method = item ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Save failed');
        return;
      }
      if (!item) {
        setName('');
        setDescription('');
        setPrice('');
        setImagePath(PRODUCT_PHOTOS[0]);
      }
      router.refresh();
      onDone?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 140px 160px auto', gap: 20, alignItems: 'end' }}
    >
      <div>
        <label style={labelStyle}>NAME</label>
        <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div>
        <label style={labelStyle}>DESCRIPTION</label>
        <input style={inputStyle} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>PRICE ($)</label>
        <input
          style={inputStyle}
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </div>
      <div>
        <label style={labelStyle}>PHOTO</label>
        <select style={{ ...inputStyle, cursor: 'pointer' }} value={imagePath} onChange={(e) => setImagePath(e.target.value)}>
          {PRODUCT_PHOTOS.map((p) => (
            <option key={p} value={p}>
              {p.replace('/photo-', '').replace('.png', '')}
            </option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {item && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        )}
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
            whiteSpace: 'nowrap',
          }}
        >
          {saving ? 'SAVING...' : item ? 'SAVE' : 'ADD ITEM'}
        </button>
      </div>
      {error && <div style={{ gridColumn: '1 / -1', fontSize: 13, color: RED }}>{error}</div>}
    </form>
  );
}
