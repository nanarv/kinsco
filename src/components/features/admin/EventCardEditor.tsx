'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RED, RED_16, CREAM } from '@/lib/theme';
import { STATUS_LABELS, CTA_LABELS, ctaHref, type EventStatus } from '@/lib/events';
import FeaturedItemsManager from '@/components/features/admin/FeaturedItemsManager';

const STATUSES = ['draft', 'open', 'walkup', 'past'] as const;

interface MenuItemOption {
  id: string;
  name: string;
}

interface FeaturedItem {
  id: string;
  note: string;
  menuItem: { id: string; name: string };
}

interface EventCardEditorProps {
  popUp?: {
    id: string;
    slug: string;
    name: string;
    description: string;
    eventDate: string;
    eventTime: string;
    location: string;
    status: string;
    pickupNote: string;
    hostLabel: string;
    hostNote: string;
  };
  featuredItems: FeaturedItem[];
  allMenuItems: MenuItemOption[];
}

// Inline-editable text that looks exactly like the real card's display text until
// you interact with it — a faint underline is the only hint it's a field, same
// affordance as the pre-order page's other admin inputs.
const editableStyle = {
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: RED,
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  borderBottom: `1px dashed ${RED_16}`,
} as const;

const sectionLabelStyle = { fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 8 } as const;

function autoGrow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

// Wraps like the real card's text instead of clipping/scrolling — a plain <input>
// can't grow with content, so longer notes got cut off at the field's edge.
function AutoTextarea({
  value,
  onChange,
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  style: React.CSSProperties;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
        autoGrow(e.target);
      }}
      ref={autoGrow}
      rows={1}
      style={{ ...style, resize: 'none', overflow: 'hidden', display: 'block' }}
    />
  );
}

export default function EventCardEditor({ popUp, featuredItems, allMenuItems }: EventCardEditorProps) {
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only an existing event has something to preview — a brand-new one goes straight
  // to its edit page on create, same as before.
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');

  async function handleSave() {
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
    };
    try {
      const res = await fetch(popUp ? `/api/admin/popups/${popUp.id}` : '/api/admin/popups', {
        method: popUp ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? 'Save failed');
        return;
      }
      if (popUp) {
        router.refresh();
        setMode('preview');
      } else {
        router.push(`/admin/popups/${data.id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  if (mode === 'preview' && popUp) {
    return (
      <div>
        <div style={{ border: `2px solid ${RED}`, borderRadius: 34, background: CREAM, padding: '30px 36px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div
              style={{
                flex: 'none',
                padding: '7px 16px',
                borderRadius: 100,
                border: `2px solid ${RED}`,
                background: RED,
                color: CREAM,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 1.3,
                whiteSpace: 'nowrap',
              }}
            >
              {STATUS_LABELS[status as EventStatus] ?? status}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, marginTop: 14, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 38, fontWeight: 500, letterSpacing: -1, lineHeight: 1.05 }}>{name}</div>
              <div style={{ fontSize: 18, lineHeight: 1.4, marginTop: 8, maxWidth: '46ch' }}>{description}</div>
            </div>
            <div style={{ fontSize: 16, lineHeight: 1.65, textAlign: 'right', flex: 'none' }}>
              <div>{eventDate}</div>
              <div>{eventTime}</div>
              <div>{location}</div>
            </div>
          </div>

          <div style={{ marginTop: 30, paddingTop: 26, borderTop: `2px solid ${RED}`, display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 40 }}>
            <div>
              <div style={sectionLabelStyle}>WHAT&apos;S AVAILABLE</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {featuredItems.map((f) => (
                  <div key={f.id} style={{ fontSize: 17, fontWeight: 500 }}>
                    {f.menuItem.name}
                    {f.note && <span style={{ fontSize: 14, fontWeight: 400, opacity: 0.8 }}> — {f.note}</span>}
                  </div>
                ))}
                {featuredItems.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>Nothing featured yet.</div>}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div>
                <div style={sectionLabelStyle}>PICKUP</div>
                <div style={{ fontSize: 16, lineHeight: 1.5 }}>{pickupNote}</div>
              </div>
              <div>
                <div style={sectionLabelStyle}>{hostLabel}</div>
                <div style={{ fontSize: 16, lineHeight: 1.5, maxWidth: '38ch' }}>{hostNote}</div>
              </div>
              <Link
                href={ctaHref(status as EventStatus, popUp.slug)}
                style={{
                  alignSelf: 'flex-start',
                  textDecoration: 'none',
                  padding: '13px 26px',
                  borderRadius: 100,
                  background: status === 'past' ? 'transparent' : RED,
                  color: status === 'past' ? RED : CREAM,
                  border: `3px solid ${RED}`,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 1.4,
                }}
              >
                {CTA_LABELS[status as EventStatus] ?? 'PRE-ORDER FOR THIS EVENT'}
              </Link>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button
            onClick={() => setMode('edit')}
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
            }}
          >
            EDIT
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          border: `2px solid ${RED}`,
          borderRadius: 34,
          background: CREAM,
          padding: '30px 36px 22px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              flex: 'none',
              padding: '7px 16px',
              borderRadius: 100,
              border: `2px solid ${RED}`,
              background: RED,
              color: CREAM,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1.3,
              cursor: 'pointer',
              fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s} style={{ color: RED, background: CREAM }}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, marginTop: 14, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ ...editableStyle, fontSize: 38, fontWeight: 500, letterSpacing: -1, lineHeight: 1.05, width: '100%' }}
            />
            <AutoTextarea
              value={description}
              onChange={setDescription}
              style={{ ...editableStyle, fontSize: 18, lineHeight: 1.4, marginTop: 10, width: '100%', maxWidth: '46ch' }}
            />
          </div>
          <div style={{ fontSize: 16, lineHeight: 1.65, textAlign: 'right', flex: 'none' }}>
            <input value={eventDate} onChange={(e) => setEventDate(e.target.value)} style={{ ...editableStyle, fontSize: 16, textAlign: 'right', width: 220 }} />
            <input value={eventTime} onChange={(e) => setEventTime(e.target.value)} style={{ ...editableStyle, fontSize: 16, textAlign: 'right', width: 220, display: 'block', marginTop: 4 }} />
            <input value={location} onChange={(e) => setLocation(e.target.value)} style={{ ...editableStyle, fontSize: 16, textAlign: 'right', width: 220, display: 'block', marginTop: 4 }} />
          </div>
        </div>

        <div
          style={{
            marginTop: 30,
            paddingTop: 26,
            borderTop: `2px solid ${RED}`,
            display: 'grid',
            gridTemplateColumns: '1.15fr 1fr',
            gap: 40,
          }}
        >
          <div>
            <div style={sectionLabelStyle}>WHAT&apos;S AVAILABLE</div>
            {popUp ? (
              <FeaturedItemsManager popUpId={popUp.id} featuredItems={featuredItems} allMenuItems={allMenuItems} />
            ) : (
              <div style={{ fontSize: 14, opacity: 0.6 }}>Save the event first, then come back to add menu items.</div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <div style={sectionLabelStyle}>PICKUP</div>
              <AutoTextarea value={pickupNote} onChange={setPickupNote} style={{ ...editableStyle, fontSize: 16, lineHeight: 1.5, width: '100%' }} />
            </div>
            <div>
              <input
                value={hostLabel}
                onChange={(e) => setHostLabel(e.target.value)}
                style={{ ...editableStyle, fontSize: 11, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', width: '100%', marginBottom: 8 }}
              />
              <AutoTextarea value={hostNote} onChange={setHostNote} style={{ ...editableStyle, fontSize: 16, lineHeight: 1.5, width: '100%' }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, marginTop: 12 }}>
        {error && <div style={{ fontSize: 13, color: RED }}>{error}</div>}
        <button
          onClick={handleSave}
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
          {saving ? 'SAVING...' : popUp ? 'SAVE CHANGES' : 'CREATE EVENT'}
        </button>
      </div>
    </div>
  );
}
