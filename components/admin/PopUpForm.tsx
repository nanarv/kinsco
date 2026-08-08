'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

const STATUSES = ['draft', 'open', 'few', 'walkup', 'soldout', 'past'] as const;

interface PopUpFormProps {
  popUp?: {
    id: string;
    name: string;
    description: string;
    eventDate: string;
    eventTime: string;
    location: string;
    status: string;
    pickupNote: string;
    hostLabel: string;
    hostNote: string;
    capacityNote: string;
  };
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

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input style={inputStyle} value={value} onChange={(e) => onChange(e.target.value)} required={required} />
    </div>
  );
}

export default function PopUpForm({ popUp }: PopUpFormProps) {
  const router = useRouter();
  const [name, setName] = useState(popUp?.name ?? '');
  const [description, setDescription] = useState(popUp?.description ?? '');
  const [eventDate, setEventDate] = useState(popUp?.eventDate ?? '');
  const [eventTime, setEventTime] = useState(popUp?.eventTime ?? '');
  const [location, setLocation] = useState(popUp?.location ?? '');
  const [status, setStatus] = useState(popUp?.status ?? 'draft');
  const [pickupNote, setPickupNote] = useState(popUp?.pickupNote ?? '');
  const [hostLabel, setHostLabel] = useState(popUp?.hostLabel ?? 'ABOUT THE HOST');
  const [hostNote, setHostNote] = useState(popUp?.hostNote ?? '');
  const [capacityNote, setCapacityNote] = useState(popUp?.capacityNote ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      eventDate: eventDate.trim(),
      eventTime: eventTime.trim(),
      location: location.trim(),
      status,
      pickupNote: pickupNote.trim(),
      hostLabel: hostLabel.trim(),
      hostNote: hostNote.trim(),
      capacityNote: capacityNote.trim(),
    };

    const url = popUp ? `/api/admin/popups/${popUp.id}` : '/api/admin/popups';
    const method = popUp ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? 'Save failed');
        return;
      }
      if (!popUp) {
        router.push(`/admin/popups/${data.id}`);
      } else {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 640 }}>
      <Field label="NAME" value={name} onChange={setName} required />
      <Field label="DESCRIPTION" value={description} onChange={setDescription} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Field label="EVENT DATE" value={eventDate} onChange={setEventDate} required />
        <Field label="EVENT TIME" value={eventTime} onChange={setEventTime} required />
      </div>
      <Field label="LOCATION" value={location} onChange={setLocation} required />

      <div>
        <label style={labelStyle}>STATUS</label>
        <select style={{ ...inputStyle, cursor: 'pointer' }} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <Field label="PICKUP NOTE" value={pickupNote} onChange={setPickupNote} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
        <Field label="HOST LABEL" value={hostLabel} onChange={setHostLabel} />
        <Field label="HOST NOTE" value={hostNote} onChange={setHostNote} />
      </div>
      <Field label="CAPACITY NOTE" value={capacityNote} onChange={setCapacityNote} />

      {error && <div style={{ fontSize: 13, color: RED }}>{error}</div>}

      <button
        type="submit"
        disabled={saving}
        style={{
          alignSelf: 'flex-start',
          padding: '13px 26px',
          borderRadius: 100,
          border: `3px solid ${RED}`,
          background: RED,
          color: CREAM,
          fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1.4,
          cursor: 'pointer',
          opacity: saving ? 0.6 : 1,
        }}
      >
        {saving ? 'SAVING...' : popUp ? 'SAVE CHANGES' : 'CREATE POP-UP'}
      </button>
    </form>
  );
}
