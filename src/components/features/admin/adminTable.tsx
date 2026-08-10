'use client';

import { useEffect, useRef, useState } from 'react';
import { RED, RED_16, RED_40, CREAM, FONT_FAMILY } from '@/lib/theme';

// Shared chrome for the admin editing tables (menu items, sets). These are dense
// working lists rather than customer-facing pages, so they run on their own tighter
// metrics — kept in one place so the tables can't drift apart.

export const COMPACT_IMAGE_COL_PX = 88;
export const COMPACT_THUMB_PX = 54;
export const DELETE_GUTTER_PX = 40;

export const compactRowStyle = (columns: string, isFirst: boolean) =>
  ({
    display: 'grid',
    gridTemplateColumns: columns,
    minHeight: 78,
    borderTop: isFirst ? 'none' : `2px solid ${RED}`,
    // Anchors the delete control, which sits outside the table border.
    position: 'relative',
  }) as const;

export const compactImageCellStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '10px',
  borderRight: `2px solid ${RED}`,
} as const;

export const compactContentCellStyle = {
  padding: '10px 16px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 2,
  minWidth: 0,
} as const;

export const compactTrailingCellStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '10px 12px',
  borderLeft: `2px solid ${RED}`,
} as const;

export const bareInputStyle = {
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: RED,
  fontFamily: FONT_FAMILY,
  width: '100%',
  padding: '2px 0',
  borderBottom: `1px dashed ${RED_16}`,
} as const;

export const smallControlStyle = {
  border: `1.5px solid ${RED_40}`,
  borderRadius: 6,
  padding: '4px 8px',
  outline: 'none',
  background: 'transparent',
  color: RED,
  fontFamily: FONT_FAMILY,
  fontSize: 12,
} as const;

export function IconX({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" focusable="false">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function IconPlus({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

/**
 * The delete control that sits in the gutter outside the table, centred on its row.
 * Arms on the first click and deletes on the second, disarming itself after a few
 * seconds — a confirm step that doesn't block the page the way a native modal does.
 */
export function RowDeleteButton({ onDelete, label, busy = false }: { onDelete: () => void; label: string; busy?: boolean }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function handleClick() {
    if (timer.current) clearTimeout(timer.current);
    if (armed) {
      setArmed(false);
      onDelete();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 4000);
  }

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      title={armed ? 'Click again to delete' : `Delete ${label || 'this row'}`}
      aria-label={armed ? `Confirm delete ${label}` : `Delete ${label}`}
      style={{
        position: 'absolute',
        right: -DELETE_GUTTER_PX + 8,
        top: '50%',
        transform: 'translateY(-50%)',
        width: 24,
        height: 24,
        borderRadius: '50%',
        border: armed ? `1.5px solid ${RED}` : '1.5px solid transparent',
        background: armed ? RED : 'transparent',
        color: armed ? CREAM : RED_40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: busy ? 'default' : 'pointer',
        padding: 0,
        transition: 'background 0.15s ease, color 0.15s ease, border-color 0.15s ease',
      }}
    >
      <IconX size={13} />
    </button>
  );
}

/** A full-width bar inside the table — used for "add row" and "save changes". */
export function TableBar({
  onClick,
  disabled = false,
  emphasis = false,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  emphasis?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'block',
        width: '100%',
        borderTop: `2px solid ${RED}`,
        borderLeft: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        background: emphasis ? RED : 'transparent',
        color: emphasis ? CREAM : RED,
        opacity: disabled && !emphasis ? 0.45 : 1,
        fontFamily: FONT_FAMILY,
        fontSize: emphasis ? 13 : 12,
        fontWeight: 700,
        letterSpacing: emphasis ? 1.4 : 1.2,
        padding: emphasis ? '16px 20px' : '14px 20px',
        cursor: disabled ? 'default' : 'pointer',
        transition: 'background 0.2s ease, color 0.2s ease, opacity 0.2s ease',
      }}
    >
      {children}
    </button>
  );
}
