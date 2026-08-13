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
  /** The drawn line mark, used where the link is icon-only (the footer). */
  icon: React.ReactNode;
  /** A circular badge from the Kinsco icon set, used where the platform's name is spelled
   * out beside it (the Contact page's follow row) — the badges are abstract, so they only
   * work when they aren't the thing identifying the destination. */
  badge: string;
}

/** Both the footer's rule and these icons' strokes are drawn at this weight. */
export const SOCIAL_STROKE = 1.5;
/** The viewBox's own unit count — rendering at exactly this size makes SOCIAL_STROKE that
 * many pixels on screen, which any other render size would scale off its nominal value. */
export const SOCIAL_ICON_PX = 24;

export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'Instagram',
    ariaLabel: 'Kinsco on Instagram',
    href: 'https://instagram.com/kinsco.cafe',
    badge: '/follow-instagram.webp',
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
    badge: '/follow-tiktok.webp',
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
    badge: '/follow-substack.webp',
    icon: (
      <>
        <path d="M5 4.8h14" />
        <path d="M5 9.7h14" />
        <path d="M5 14.6v5.9l7-3.4 7 3.4v-5.9z" />
      </>
    ),
  },
];

/** The shared glyph. `size` defaults to the nominal 24 the strokes are drawn for. */
export function SocialIcon({ icon, size = SOCIAL_ICON_PX }: { icon: React.ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={SOCIAL_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon}
    </svg>
  );
}
