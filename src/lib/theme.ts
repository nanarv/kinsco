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

/*
 * The site's tracking, set on <body> in globals.css. Exported for the same reason as
 * SITE_LINE_HEIGHT: both are declared in em, so they resolve to a fixed pixel amount at the
 * body's 16px and descendants inherit *that*, not the rule. Anything setting its own
 * font-size has to restate this to get the site's spacing at its own size.
 */
export const SITE_TRACKING = '-0.02em';

/*
 * The default treatment for the site's furniture — the top nav's links, the labels under the
 * buildings on /town, the footer's link, the event names in the nav dropdown. Restored from
 * the nav this site had at 3c4eb7f (9 Aug), before the links were removed: medium weight and
 * the site's own tracking, which reads as navigation rather than as a heading.
 *
 * No size: each place sets its own, because these run from 15px in the nav down to 13px in the
 * footer. Tracking is restated from SITE_TRACKING rather than inherited precisely because they
 * all set a size — see that constant's note for why inheriting it isn't the same thing.
 */
export const UI_TEXT = {
  fontWeight: 500,
  letterSpacing: SITE_TRACKING,
} as const;

/* The sizes that treatment appears at, largest to smallest. */
export const UI_SIZE = {
  /** Nav links, and the labels under the buildings on /town. */
  nav: 15,
  /** Event names in the nav's pre-order dropdown — a title, but inside a 320px panel. */
  cardTitle: 16,
  /** The footer's link, deliberately quieter than the nav at the other end of the page. */
  footer: 13,
} as const;

/*
 * The one place that stays bold: "Kinsco × Haibayo" at 52px atop the pre-order page. It is a
 * page heading rather than furniture, so it keeps the display treatment.
 *
 * The tracking is an em ratio rather than the −1.6px it used to carry, because that px value
 * only reads correctly at the 52px it was picked for. As a ratio it's −1.6/52, so the heading
 * is unchanged to within a hundredth of a pixel but would survive being reused at any size.
 */
export const EVENT_HEADING = {
  fontWeight: 700,
  letterSpacing: '-0.0308em',
  lineHeight: 1.05,
} as const;

/*
 * The one page container. Every page on the site — public and admin — sits inside a
 * PAGE_MAX-wide column with a PAGE_GUTTER on each side, applied once in
 * src/app/layout.tsx. Pages set their own *vertical* padding and nothing horizontal:
 * a page that adds side padding of its own is what made content jump sideways from
 * one page to the next, so the left edge of a heading on /events lines up with the
 * left edge of a heading on /pre-order only because neither page gets a say in it.
 *
 * Narrower is fine — a prose column or a centered panel can cap itself below PAGE_MAX
 * (see TEXT_MEASURE). Wider is not: use fullBleedStyle, which is the deliberate exit.
 */
export const PAGE_MAX = 1092;

/*
 * The side padding every page sits inside. 107 = the 63px the layout used to apply (space
 * once reserved for the fixed checkerboard strips) plus the 44px /events added on top of
 * it — the roomiest of the per-page paddings, and the one worth keeping. Together with
 * PAGE_MAX it reproduces the old /events geometry exactly, at every width: content 1092
 * wide, 107px of air each side until the column is capped, then centred.
 */
export const PAGE_GUTTER = 107;

/*
 * The measure for running prose — About's paragraphs, the Creations intro. Narrower than
 * PAGE_MAX on purpose: ~70 characters at those sizes, which is about as wide as a line
 * of text can get before the eye loses its place returning to the left edge.
 */
export const TEXT_MEASURE = 576;

/*
 * How far the site's furniture sits from the edge of the window: EDGE_INSET_LEFT for the
 * mascot, EDGE_INSET_RIGHT for the top nav's links and the footer.
 *
 * Deliberately not the page gutter. Content is held to the PAGE_MAX column; the nav and the
 * footer are chrome, so they hang off the window instead — which is why both sit outside the
 * page container in src/app/layout.tsx.
 *
 * The right is the wider of the two by 16px: the mascot is a drawing with its own air built
 * into the artwork, where the nav is text that ends on a hard edge.
 */
export const EDGE_INSET_LEFT = 32;
export const EDGE_INSET_RIGHT = 48;

/*
 * Escapes the container for one element so it spans the whole window — currently only
 * the door on `/`, whose zoom has to cover the screen. `100%` in a margin resolves
 * against the container's content width, so the two margins give back exactly the space
 * the 100vw width takes: the element paints edge to edge without occupying any more of
 * the column than it did before.
 */
export const fullBleedStyle = {
  width: '100vw',
  marginInline: 'calc((100% - 100vw) / 2)',
} as const;
