'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RED, CREAM, RED_16 } from '@/lib/theme';
import { statusLabel, ctaFor, type EventStatus } from '@/lib/events';
import { FeaturedItemRow, EventMetaLines, EventNoteSection } from './eventCardElements';

export interface EventCardData {
  id: string;
  slug: string;
  name: string;
  desc: string;
  date: string;
  time: string;
  location: string;
  status: EventStatus;
  preorderOpensOn: string;
  info: string;
  items: { img: string | null; name: string; note: string }[];
}

// Tilt and overlap match the design handoff's defaults exactly (cardTilt 1.1deg,
// cardOverlap 26px). The handoff calls out the tilt as deliberately constant — it
// does not change when a card opens.
const TILT_DEG = 1.1;
const OVERLAP_PX = 26;

// Cards currently render permanently expanded. The tap-to-open / tap-to-close
// interaction below is intact and reachable by flipping this back to false.
const ALWAYS_OPEN = true;

// Always-open cards end on the featured-item list, so the last cookie image sits
// right at the bottom edge. The 26px stack overlap was tuned for collapsed cards
// (nothing but the tap hint down there) and crowds that cookie against the next
// card's top border — the constant tilt swings a corner ~10px further up on one
// side, which is what makes it read as a collision. Pull the overlap most of the
// way back and give the card more room below its content. Measured at 1400px: the
// three-item cards (the tightest) go from a 17px cookie-to-border gap to ~45px.
const OPEN_OVERLAP_PX = 14;

export default function EventCardStack({ events }: { events: EventCardData[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div style={{ padding: '24px 24px 56px', maxWidth: 1180, margin: '0 auto' }}>
      {/*
        On a phone there genuinely isn't room for two columns, so the head stacks. When
        it does, the date block has to switch to left alignment — right-aligned text at
        the start of a full-width line is what made the wrap look like a bug.
      */}
      <style>{`
        @media (max-width: 700px) {
          .event-card-head { flex-direction: column; align-items: flex-start; }
          .event-card-head > :last-child { text-align: left; }
        }
      `}</style>
      {events.map((e, i) => {
        const open = ALWAYS_OPEN || openId === e.id;
        const tilt = (i % 2 === 0 ? -1 : 1) * TILT_DEG;

        return (
          <div
            key={e.id}
            style={{
              marginTop: i === 0 ? 0 : -(ALWAYS_OPEN ? OPEN_OVERLAP_PX : OVERLAP_PX),
              position: 'relative',
              zIndex: open ? 10 : i + 1,
            }}
          >
            <div
              onClick={ALWAYS_OPEN ? undefined : () => setOpenId((prev) => (prev === e.id ? null : e.id))}
              style={{
                border: `2px solid ${RED}`,
                borderRadius: 34,
                background: CREAM,
                padding: ALWAYS_OPEN ? '30px 36px 38px' : '30px 36px 22px',
                transform: `rotate(${tilt}deg)`,
                cursor: ALWAYS_OPEN ? 'default' : 'pointer',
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
                  {statusLabel(e.status, e.preorderOpensOn)}
                </div>
              </div>

              <div
                className="event-card-head"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 24,
                  marginTop: 14,
                  flexWrap: 'wrap',
                }}
              >
                {/*
                  `flex: 1 1 280px` is what keeps the date block on this line. Without a
                  flex-basis the title/description sized to its content, and flexbox wraps
                  before it shrinks — so longer names (Logan Square, Mochi-Center) pushed
                  the dates onto their own line, still right-aligned, which read as broken.
                  Now the text column absorbs the leftover space and wraps internally.
                */}
                <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                  <div style={{ fontSize: 38, fontWeight: 500, letterSpacing: -1, lineHeight: 1.05 }}>{e.name}</div>
                  <div style={{ fontSize: 18, lineHeight: 1.4, marginTop: 8 }}>{e.desc}</div>
                </div>
                <EventMetaLines date={e.date} time={e.time} location={e.location} />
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
                        <FeaturedItemRow key={idx} item={it} />
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                    <EventNoteSection label="INFO" note={e.info} />
                    {(() => {
                      const cta = ctaFor(e.status, e.slug);
                      if (!cta) return null;
                      return (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                          <Link
                            href={cta.href}
                            onClick={(evt) => evt.stopPropagation()}
                            style={{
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
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {!ALWAYS_OPEN && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: 50,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: 1.4,
                  }}
                >
                  {open ? 'TAP TO CLOSE' : 'TAP FOR DETAILS'}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
