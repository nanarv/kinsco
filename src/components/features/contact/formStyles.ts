import { RED, CREAM } from '@/lib/theme';

// Shared by the two forms on /townhall/contact so the "Feedback" section is visibly the
// same instrument as the contact box above it, just asking for something different.

export const fieldLabelStyle = {
  display: 'block',
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: 1.4,
  marginBottom: 8,
} as const;

export const fieldInputStyle = {
  width: '100%',
  border: 'none',
  borderBottom: `2px solid ${RED}`,
  outline: 'none',
  background: 'transparent',
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  color: RED,
  padding: '0 0 10px',
} as const;

/** The big message textareas, which drop the underline the one-line fields keep — the box's
 * own outline already holds them, and a rule under something that tall reads as a stray
 * line across the card rather than as a field. Spread a size on top of this. */
export const messageAreaStyle = {
  ...fieldInputStyle,
  borderBottom: 'none',
  resize: 'vertical',
  fontWeight: 500,
} as const;

/** The rounded outline both forms sit inside. */
export const formBoxStyle = {
  border: `2px solid ${RED}`,
  borderRadius: 34,
  padding: '38px 40px',
} as const;

export const contactFieldsRowStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '32px 40px',
  marginTop: 36,
} as const;

export function submitButtonStyle(ready: boolean) {
  return {
    padding: '18px 36px',
    borderRadius: 100,
    border: 'none',
    background: RED,
    color: CREAM,
    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
    fontSize: 18,
    fontWeight: 700,
    cursor: ready ? 'pointer' : 'not-allowed',
    opacity: ready ? 1 : 0.5,
    flex: 'none',
  } as const;
}

// Only the submit button lives on this row now, so it sits at the right edge of the box
// above it rather than being spaced against anything.
export const footerRowStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 24,
  flexWrap: 'wrap',
  marginTop: 28,
} as const;

export const statusNoteStyle = { fontSize: 14, marginTop: 16 } as const;
