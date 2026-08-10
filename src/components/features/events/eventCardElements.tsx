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
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.img} alt="" style={{ width: 52, height: 52, objectFit: 'contain', flex: 'none' }} />
      ) : (
        <div style={{ width: 52, height: 52, flex: 'none' }} />
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 17, fontWeight: 500 }}>{item.name}</div>
        <div style={{ fontSize: 14, opacity: 0.8 }}>{item.note}</div>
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

export function EventNoteSection({ label, note, maxWidth }: { label: string; note: string; maxWidth?: string }) {
  if (!note) return null;
  return (
    <div>
      <div style={eventSectionLabelStyle}>{label}</div>
      <div style={{ fontSize: 16, lineHeight: 1.5, maxWidth }}>{note}</div>
    </div>
  );
}
