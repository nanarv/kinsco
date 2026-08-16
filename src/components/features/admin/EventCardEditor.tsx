'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RED, RED_16, CREAM, SITE_LINE_HEIGHT } from '@/lib/theme';
import { statusLabel, ctaFor, type EventStatus } from '@/lib/events';
import FeaturedItemsManager from '@/components/features/admin/FeaturedItemsManager';
import { FeaturedItemRow, EventMetaLines, EventNoteSection } from '@/components/features/events/eventCardElements';

const STATUSES = ['draft', 'opening_soon', 'open', 'closed', 'walkup', 'past'] as const;

/** Admin-facing names for the dropdown, title-cased to match the public pill. */
const STATUS_OPTION_LABELS: Record<(typeof STATUSES)[number], string> = {
  draft: 'Draft (Hidden)',
  opening_soon: 'Pre-Order Opens On…',
  open: 'Pre-Orders Open',
  closed: 'Pre-Orders Closed',
  walkup: 'Walk-Up Only',
  past: 'Past',
};

interface MenuItemOption {
  id: string;
  name: string;
}

interface FeaturedItem {
  id: string;
  note: string;
  menuItem: { id: string; name: string; imagePath: string | null };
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
    preorderOpensOn: string;
    infoNote: string;
    eventStartDate?: Date | string | null;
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

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// `<input type="date">` value ("YYYY-MM-DD") for whatever eventStartDate came back as
// (Date from Prisma, or an ISO string once it's round-tripped through JSON).
function toDateInputValue(d?: Date | string | null): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

// Parses the date input's "YYYY-MM-DD" as a UTC calendar date (not local time) so the
// displayed day-of-week can't shift by one depending on the admin's timezone, then
// formats it the same way the pre-order handoff writes dates by hand, e.g. "Saturday,
// August 22".
function formatEventDateDisplay(dateInputValue: string): string {
  const [y, m, d] = dateInputValue.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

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
  const [eventStartDate, setEventStartDate] = useState(toDateInputValue(popUp?.eventStartDate));
  const [location, setLocation] = useState(popUp?.location ?? '');
  const [status, setStatus] = useState(popUp?.status ?? 'draft');
  const [preorderOpensOn, setPreorderOpensOn] = useState(popUp?.preorderOpensOn ?? '');
  const [infoNote, setInfoNote] = useState(popUp?.infoNote ?? '');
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
      eventStartDate,
      status,
      preorderOpensOn: preorderOpensOn.trim(),
      infoNote: infoNote.trim(),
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
        <div style={{ border: `2px solid ${RED}`, borderRadius: 34, background: CREAM, padding: '30px 36px 22px', lineHeight: SITE_LINE_HEIGHT }}>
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
              {statusLabel(status as EventStatus, preorderOpensOn)}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, marginTop: 14, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 38, fontWeight: 500, letterSpacing: -1, lineHeight: 1.05 }}>{name}</div>
              <div style={{ fontSize: 18, lineHeight: 1.4, marginTop: 8, maxWidth: '46ch' }}>{description}</div>
            </div>
            <EventMetaLines date={eventDate} time={eventTime} location={location} />
          </div>

          <div style={{ marginTop: 30, paddingTop: 26, borderTop: `2px solid ${RED}`, display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 40 }}>
            <div>
              <div style={sectionLabelStyle}>WHAT&apos;S AVAILABLE</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {featuredItems.map((f) => (
                  <FeaturedItemRow key={f.id} item={{ img: f.menuItem.imagePath, name: f.menuItem.name, note: f.note }} />
                ))}
                {featuredItems.length === 0 && <div style={{ fontSize: 14, opacity: 0.6 }}>Nothing featured yet.</div>}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <EventNoteSection label="INFO" note={infoNote} />
              {(() => {
                const cta = ctaFor(status as EventStatus, popUp.slug);
                if (!cta) return null;
                return (
                  <Link
                    href={cta.href}
                    style={{
                      alignSelf: 'flex-end',
                      textDecoration: 'none',
                      padding: '13px 26px',
                      borderRadius: 100,
                      background: RED,
                      color: CREAM,
                      border: `3px solid ${RED}`,
                      fontSize: 12,
                      fontWeight: 700,
                      letterSpacing: 1.4,
                    }}
                  >
                    {cta.label}
                  </Link>
                );
              })()}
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
          lineHeight: SITE_LINE_HEIGHT,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          {/* The oval is the container now, so the date sits inside the pill exactly
              where it appears on the live card. */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flex: 'none',
              padding: '7px 16px',
              borderRadius: 100,
              border: `2px solid ${RED}`,
              background: RED,
            }}
          >
            <style>{`.status-date::placeholder { color: rgba(255,255,255,0.55); }`}</style>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Event status"
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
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
                  {STATUS_OPTION_LABELS[s]}
                </option>
              ))}
            </select>

            {status === 'opening_soon' && (
              <input
                className="status-date"
                value={preorderOpensOn}
                onChange={(e) => setPreorderOpensOn(e.target.value)}
                placeholder="09/12"
                aria-label="Date pre-orders open"
                style={{
                  width: 56,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  borderBottom: '1px dashed rgba(255,255,255,0.5)',
                  color: CREAM,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 1.3,
                  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                  padding: 0,
                }}
              />
            )}
          </div>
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
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, opacity: 0.6 }}>PICKUP DATE (for reminder email)</div>
              <input
                type="date"
                value={eventStartDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setEventStartDate(val);
                  if (val) setEventDate(formatEventDateDisplay(val));
                }}
                style={{ ...editableStyle, fontSize: 14, textAlign: 'right', width: 220 }}
              />
            </div>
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
              <div style={sectionLabelStyle}>INFO</div>
              <AutoTextarea value={infoNote} onChange={setInfoNote} style={{ ...editableStyle, fontSize: 16, lineHeight: 1.5, width: '100%' }} />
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
