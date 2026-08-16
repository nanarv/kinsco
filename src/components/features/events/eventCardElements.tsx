import Image from 'next/image';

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

export const eventSectionLabelStyle = { fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 8 } as const;

export function EventNoteSection({ label, note }: { label: string; note: string }) {
  if (!note) return null;
  return (
    <div>
      <div style={eventSectionLabelStyle}>{label}</div>
      <div style={{ fontSize: 16, lineHeight: 1.5 }}>{note}</div>
    </div>
  );
}
