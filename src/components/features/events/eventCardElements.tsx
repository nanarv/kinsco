import Image from 'next/image';
import { RED, CREAM, SERIF_FAMILY } from '@/lib/theme';

// Shared verbatim between the live event card (EventCardStack) and the admin
// editors (EventCardEditor's preview, FeaturedItemsManager's edit list) — so the
// admin can never drift from what customers actually see.
export interface FeaturedItemData {
  img: string | null;
  name: string;
  note: string;
}

export function FeaturedItemRow({ item, trailing }: { item: FeaturedItemData; trailing?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      {item.img ? (
        <Image src={item.img} alt="" width={52} height={52} style={{ objectFit: 'contain', flex: 'none' }} />
      ) : (
        <div style={{ width: 52, height: 52, flex: 'none' }} />
      )}
      {/* Both lines set their own leading: the body default is tighter than the font
          size, which collides as soon as a long name or note wraps (narrow screens,
          and the admin preview's narrower column). */}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 17, fontWeight: 500, lineHeight: 1.25 }}>{item.name}</div>
        <div style={{ fontSize: 14, opacity: 0.8, lineHeight: 1.35 }}>{item.note}</div>
      </div>
      {trailing}
    </div>
  );
}

export function EventMetaLines({
  date,
  time,
  location,
  align = 'right',
}: {
  date: string;
  time: string;
  location: string;
  align?: 'left' | 'right';
}) {
  return (
    <div style={{ fontSize: 16, lineHeight: 1.65, textAlign: align, flex: 'none' }}>
      <div>{date}</div>
      <div>{time}</div>
      <div>{location}</div>
    </div>
  );
}

/**
 * The card's status line ("Pre-Orders Open", "Walk-Up Only").
 *
 * It used to be a red-filled pill, which was visually identical to the red-filled
 * "Pre-Order Here" link further down the same card — so a label that does nothing
 * looked exactly as clickable as the one control that does. It is now unfilled,
 * unbordered red serif text: nothing about it reads as a button, and the CTA is the
 * only filled shape on the card.
 */
export function EventStatusPill({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <div
        style={{
          flex: 'none',
          fontFamily: SERIF_FAMILY,
          fontSize: 17,
          fontWeight: 600,
          fontStyle: 'italic',
          letterSpacing: 0.2,
          lineHeight: 1.2,
          color: RED,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
}

/*Buttons for pre order or seeing menu*/
export const eventCtaStyle = {
  textDecoration: 'none',
  padding: '13px 26px',
  borderRadius: 100,
  background: RED,
  color: CREAM,
  border: `3px solid ${RED}`,
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 0.4,
} as const;

/*The card's column headings — "WHAT'S AVAILABLE", "INFO".*/
export const eventSectionLabelStyle = { fontSize: 14, fontWeight: 700, letterSpacing: 1.4, marginBottom: 18 } as const;

export function EventNoteSection({ label, note }: { label: string; note: string }) {
  if (!note) return null;
  return (
    <div>
      <div style={eventSectionLabelStyle}>{label}</div>
      <div style={{ fontSize: 16, lineHeight: 1.5 }}>{note}</div>
    </div>
  );
}
