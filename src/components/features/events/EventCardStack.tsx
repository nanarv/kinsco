'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RED, CREAM, RED_16 } from '@/lib/theme';
import { STATUS_LABELS, CTA_LABELS, ctaHref, type EventStatus } from '@/lib/events';

export interface EventCardData {
  id: string;
  slug: string;
  name: string;
  desc: string;
  date: string;
  time: string;
  location: string;
  status: EventStatus;
  pickup: string;
  hostLabel: string;
  host: string;
  items: { img: string | null; name: string; note: string }[];
}

// Tilt and overlap match the design handoff's defaults exactly (cardTilt 1.1deg,
// cardOverlap 26px). The handoff calls out the tilt as deliberately constant — it
// does not change when a card opens.
const TILT_DEG = 1.1;
const OVERLAP_PX = 26;

export default function EventCardStack({ events }: { events: EventCardData[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div style={{ padding: '24px 24px 120px', maxWidth: 1180, margin: '0 auto' }}>
      {events.map((e, i) => {
        const open = openId === e.id;
        const tilt = (i % 2 === 0 ? -1 : 1) * TILT_DEG;

        return (
          <div
            key={e.id}
            style={{
              marginTop: i === 0 ? 0 : -OVERLAP_PX,
              position: 'relative',
              zIndex: open ? 10 : i + 1,
            }}
          >
            <div
              onClick={() => setOpenId((prev) => (prev === e.id ? null : e.id))}
              style={{
                border: `2px solid ${RED}`,
                borderRadius: 34,
                background: CREAM,
                padding: '30px 36px 22px',
                transform: `rotate(${tilt}deg)`,
                cursor: 'pointer',
                boxShadow: open ? `8px 10px 0 ${RED_16}` : 'none',
                transition: 'background 0.25s ease, box-shadow 0.25s ease',
              }}
            >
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
                  {STATUS_LABELS[e.status]}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 24,
                  marginTop: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 38, fontWeight: 500, letterSpacing: -1, lineHeight: 1.05 }}>{e.name}</div>
                  <div style={{ fontSize: 18, lineHeight: 1.4, marginTop: 8, maxWidth: '46ch' }}>{e.desc}</div>
                </div>
                <div style={{ fontSize: 16, lineHeight: 1.65, textAlign: 'right', flex: 'none' }}>
                  <div>{e.date}</div>
                  <div>{e.time}</div>
                  <div>{e.location}</div>
                </div>
              </div>

              {open && (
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
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>
                      WHAT&apos;S AVAILABLE
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {e.items.map((it, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          {it.img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={it.img} alt="" style={{ width: 52, height: 52, objectFit: 'contain', flex: 'none' }} />
                          ) : (
                            <div style={{ width: 52, height: 52, flex: 'none' }} />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 17, fontWeight: 500 }}>{it.name}</div>
                            <div style={{ fontSize: 14, opacity: 0.8 }}>{it.note}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 8 }}>PICKUP</div>
                      <div style={{ fontSize: 16, lineHeight: 1.5 }}>{e.pickup}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 8 }}>{e.hostLabel}</div>
                      <div style={{ fontSize: 16, lineHeight: 1.5, maxWidth: '38ch' }}>{e.host}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                      <Link
                        href={ctaHref(e.status, e.slug)}
                        onClick={(evt) => evt.stopPropagation()}
                        style={{
                          textDecoration: 'none',
                          padding: '13px 26px',
                          borderRadius: 100,
                          background: e.status === 'past' ? 'transparent' : RED,
                          color: e.status === 'past' ? RED : CREAM,
                          border: `3px solid ${RED}`,
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: 1.4,
                        }}
                      >
                        {CTA_LABELS[e.status]}
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginTop: 18,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 1.4,
                }}
              >
                {open ? 'TAP TO CLOSE' : 'TAP FOR DETAILS'}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
