// The brand red is taken from the logo artwork itself — the wordmark and mascot
// files are a flat rgb(175,31,38), so the UI matches the marks it sits beside.
// Keep this in sync with the hardcoded values in src/styles/globals.css.
export const RED = 'oklch(0.489 0.178 25)';
export const DARK_RED = 'oklch(0.349 0.158 25)';
export const CREAM = 'oklch(0.97 0.008 90)';
export const RED_40 = 'oklch(0.489 0.178 25 / 0.4)';
export const RED_16 = 'oklch(0.489 0.178 25 / 0.16)';
// The hover wash on the underlined words — the town hall speech bubble, and the
// Cookies/Buns filter on Creations. Shared so the two stay the same faintness.
export const RED_12 = 'oklch(0.489 0.178 25 / 0.12)';

export const FONT_FAMILY = 'Helvetica Neue, Helvetica, Arial, sans-serif';

// Used only for accents that must not read as UI chrome — currently the event card's
// status label. Baskerville ships with macOS/iOS; the rest of the stack is the closest
// widely-installed transitional serif, so a Windows or Android visitor still gets a
// serif rather than falling back to the body sans and losing the distinction.
export const SERIF_FAMILY = "Baskerville, 'Baskerville Old Face', 'Libre Baskerville', 'Times New Roman', serif";

// The site's display leading, set on <body> in globals.css. Tight on purpose for the
// marketing pages, but it collides when short lines stack (a name over a date), so the
// admin overrides it with readable leading — anything in the admin that must look
// exactly like the live site (the card previews) sets this back explicitly.
export const SITE_LINE_HEIGHT = 'calc(1em - 5px)';

// The side gutter every page sits inside (see src/app/layout.tsx). Exported so a
// page that needs to run edge to edge can cancel it with a negative margin of the
// same size instead of hardcoding the number in two places.
export const PAGE_GUTTER = 63;
