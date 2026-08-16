/*
 * The three places Kinsco posts, shared by the site footer and the "Follow us here" row on
 * the Contact page so the two can't drift apart.
 *
 * The marks are redrawn as single-weight line art rather than using each platform's
 * official full-colour logo — the site is entirely flat red line drawings (mascot, About
 * illustrations), and the real marks would be the only full-colour thing on it. Each link
 * carries an ariaLabel so the destination is unambiguous wherever the glyph appears
 * without its name beside it.
 */
export interface SocialLink {
  name: string;
  ariaLabel: string;
  href: string;
  /** The drawn line mark, used both icon-only (the footer) and beside the platform's
   * name (the Contact page's follow row). */
  icon: React.ReactNode;
  /** The tight bounding box of `icon`'s paths in viewBox units, stroke NOT included —
   * read off the rendered SVG with getBoundingClientRect(), not estimated from the `d`
   * strings. Re-measure whenever a path changes; everything below is derived from it. */
  bbox: [x0: number, y0: number, x1: number, y1: number];
}

/** Both the footer's rule and these icons' strokes are drawn at this weight. */
export const SOCIAL_STROKE = 1.5;
/** The viewBox's own unit count — rendering at exactly this size makes SOCIAL_STROKE that
 * many pixels on screen, which any other render size would scale off its nominal value. */
export const SOCIAL_ICON_PX = 24;

/*
 * The three marks were drawn independently and came out different sizes: Instagram's square
 * is 17 units tall, TikTok's note only 14.4, and each sits at its own height in the box.
 * Side by side that reads as sloppy spacing even when the gaps between them are identical,
 * because the eye measures the drawings, not the invisible boxes.
 *
 * So nothing here trusts where a mark happens to sit. Each one is scaled to a common ink
 * height and re-centred on the box's middle, from its measured `bbox`. Redrawing a path
 * only means re-measuring its bbox — no other number needs touching.
 */

/** The visible height every mark is normalised to, stroke included. This is Instagram's
 * natural size (17 units of path + 1.5 of stroke), so that one comes out untouched and the
 * other two grow to meet it — the smallest change that makes the set consistent. */
const TARGET_INK_HEIGHT = 18.5;
const BOX_CENTER = SOCIAL_ICON_PX / 2;

/** Fit by the larger dimension so a mark that's wider than it is tall can't overflow. */
function inkScale([x0, y0, x1, y1]: SocialLink['bbox']) {
  return (TARGET_INK_HEIGHT - SOCIAL_STROKE) / Math.max(x1 - x0, y1 - y0);
}

/**
 * How wide the mark's ink ends up, in viewBox units — and, because normalising centres it,
 * how much empty box sits on each side: `(SOCIAL_ICON_PX - width) / 2`. FollowRow uses this
 * to cancel that empty space so its gaps land on the drawings.
 */
export function socialInkWidth(link: SocialLink) {
  return (link.bbox[2] - link.bbox[0]) * inkScale(link.bbox) + SOCIAL_STROKE;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'Instagram',
    ariaLabel: 'Kinsco on Instagram',
    href: 'https://instagram.com/kinsco.cafe',
    bbox: [3.5, 3.5, 20.5, 20.5],
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="16.9" cy="7.1" r="1.15" fill="currentColor" stroke="none" />
      </>
    ),
  },
  {
    name: 'TikTok',
    ariaLabel: 'Kinsco on TikTok',
    href: 'https://tiktok.com/@kinsco.cafe',
    bbox: [6.6, 3.6, 18.5, 17.98],
    icon: (
      <>
        <path d="M13.8 3.6v10.8a3.6 3.6 0 1 1-3.2-3.6" />
        <path d="M13.8 3.6c.3 2.7 2 4.4 4.7 4.7" />
      </>
    ),
  },
  {
    name: 'Substack',
    ariaLabel: 'Kinsco on Substack',
    href: 'https://substack.com/@kinsco',
    bbox: [5, 4.8, 19, 20.5],
    icon: (
      <>
        <path d="M5 4.8h14" />
        <path d="M5 9.7h14" />
        <path d="M5 14.6v5.9l7-3.4 7 3.4v-5.9z" />
      </>
    ),
  },
];

/**
 * The shared glyph, normalised. `size` defaults to the nominal 24 the strokes are drawn
 * for; `style` is how callers apply optical margins without this needing to know about them.
 */
export function SocialIcon({
  link,
  size = SOCIAL_ICON_PX,
  style,
}: {
  link: SocialLink;
  size?: number;
  style?: React.CSSProperties;
}) {
  const scale = inkScale(link.bbox);
  const [x0, y0, x1, y1] = link.bbox;
  // Read right to left, the way SVG applies them: move the mark's own centre to the origin,
  // resize it there, then drop it on the centre of the box.
  const transform = `translate(${BOX_CENTER} ${BOX_CENTER}) scale(${scale}) translate(${-(x0 + x1) / 2} ${-(y0 + y1) / 2})`;

  return (
    <svg
      width={size}
      height={size}
      style={style}
      viewBox={`0 0 ${SOCIAL_ICON_PX} ${SOCIAL_ICON_PX}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/*
        The scale would take the stroke with it and leave the three marks at three different
        line weights, so it's pre-divided out here — stroke-width inherits, and inside a
        group scaled by `scale` a width of SOCIAL_STROKE / scale renders as SOCIAL_STROKE.
      */}
      <g transform={transform} strokeWidth={SOCIAL_STROKE / scale}>
        {link.icon}
      </g>
    </svg>
  );
}
