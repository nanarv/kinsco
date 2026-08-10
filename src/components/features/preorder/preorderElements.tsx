'use client';

import { RED, CREAM } from '@/lib/theme';

// The presentational pieces of the pre-order page, shared verbatim between the live
// customer form (PreorderForm) and the admin editor (PreorderCardEditor). Keeping one
// copy is the point: the admin preview is the real thing, not a lookalike that drifts.

export const FONT_STACK = 'Helvetica Neue, Helvetica, Arial, sans-serif';

export interface PastryRowItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imagePath: string | null;
}

export function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export const sectionHeadingStyle = { fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 } as const;

export const tableStyle = { border: `2px solid ${RED}` } as const;

/** The bordered container every pastry/set row sits in. */
export function ItemTable({ children }: { children: React.ReactNode }) {
  return <div style={tableStyle}>{children}</div>;
}

// Row geometry, exported so other surfaces (the admin menu table) can compose rows
// with editable children while staying pixel-identical to the customer-facing rows.
export const ROW_IMAGE_COL_PX = 130;

export const rowGridStyle = (hasImage: boolean, trailingWidth: number | null = 210, isFirst = false) =>
  ({
    display: 'grid',
    gridTemplateColumns: [hasImage ? `${ROW_IMAGE_COL_PX}px` : null, '1fr', trailingWidth != null ? `${trailingWidth}px` : null]
      .filter((c) => c !== null)
      .join(' '),
    minHeight: 118,
    borderTop: isFirst ? 'none' : `2px solid ${RED}`,
  }) as const;

export const rowImageCellStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '18px 14px',
  borderRight: `2px solid ${RED}`,
} as const;

export const rowContentCellStyle = {
  padding: '18px 26px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 5,
  borderRight: `2px solid ${RED}`,
  minWidth: 0,
} as const;

export const rowTrailingCellStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '18px 20px',
} as const;

/**
 * One row of the "Choose pastries" table. `trailing` is the right-hand cell — the
 * quantity stepper on the live page, a price + remove control in the admin editor —
 * so both surfaces share identical image/name/description/price rendering.
 */
export function PastryRow({
  item,
  index,
  trailing,
  trailingWidth = 210,
}: {
  item: PastryRowItem;
  index: number;
  trailing: React.ReactNode;
  trailingWidth?: number | null;
}) {
  const hasTrailing = trailing != null;
  return (
    <div style={rowGridStyle(!!item.imagePath, hasTrailing ? trailingWidth : null, index === 0)}>
      {item.imagePath && (
        <div style={rowImageCellStyle}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imagePath} alt="" style={{ width: 82, height: 82, objectFit: 'contain', display: 'block' }} />
        </div>
      )}
      <div style={{ ...rowContentCellStyle, borderRight: hasTrailing ? rowContentCellStyle.borderRight : 'none' }}>
        <div style={{ fontSize: 21, fontWeight: 500, letterSpacing: -0.3 }}>{item.name}</div>
        <div style={{ fontSize: 14, lineHeight: 1.4 }}>{item.description}</div>
        <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.5, marginTop: 3 }}>{money(item.priceCents)} each</div>
      </div>
      {hasTrailing && <div style={rowTrailingCellStyle}>{trailing}</div>}
    </div>
  );
}

/** A row in the "Sets" table — same shape as PastryRow but never has an image. */
export function SetRow({
  name,
  componentsLabel,
  priceCents,
  index,
  trailing,
  trailingWidth = 210,
}: {
  name: string;
  componentsLabel: string;
  priceCents: number;
  index: number;
  trailing: React.ReactNode;
  trailingWidth?: number | null;
}) {
  const hasTrailing = trailing != null;
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: hasTrailing ? `1fr ${trailingWidth}px` : '1fr',
        borderTop: index === 0 ? 'none' : `2px solid ${RED}`,
      }}
    >
      <div style={{ padding: '18px 26px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5, borderRight: hasTrailing ? `2px solid ${RED}` : 'none', minWidth: 0 }}>
        <div style={{ fontSize: 21, fontWeight: 500, letterSpacing: -0.3 }}>{name}</div>
        <div style={{ fontSize: 14, lineHeight: 1.4 }}>{componentsLabel}</div>
        <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.5, marginTop: 3 }}>{money(priceCents)} each</div>
      </div>
      {hasTrailing && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px 20px' }}>{trailing}</div>}
    </div>
  );
}

export const pickupPillStyle = (active: boolean) =>
  ({
    flex: '1 1 160px',
    padding: '13px 22px',
    borderRadius: 100,
    // Matches the 2px used by the pastry/sets tables.
    border: `2px solid ${RED}`,
    background: active ? RED : 'transparent',
    color: active ? CREAM : RED,
    fontFamily: FONT_STACK,
    fontSize: 15,
    fontWeight: 500,
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'background 0.2s ease, color 0.2s ease',
  }) as const;

/** The pickup-window pill row. */
export function PickupPillRow({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{children}</div>;
}
