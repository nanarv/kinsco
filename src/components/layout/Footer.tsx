import Image from 'next/image';
import Link from 'next/link';
import { RED, DARK_RED } from '@/lib/theme';

/*
 * The social marks are redrawn as single-weight line art rather than using each
 * platform's official full-colour logo — the site is entirely flat red line drawings
 * (mascot, About illustrations), and the real marks would be the only full-colour
 * thing on it. Each link carries an aria-label so the destination is unambiguous
 * regardless of how well a hand-drawn glyph reads.
 */
const LINKS = [
  {
    label: 'Kinsco on Instagram',
    href: 'https://instagram.com/kinsco.cafe',
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="16.9" cy="7.1" r="1.15" fill="currentColor" stroke="none" />
      </>
    ),
  },
  {
    label: 'Kinsco on TikTok',
    href: 'https://tiktok.com/@kinsco.cafe',
    icon: (
      <>
        <path d="M13.8 3.6v10.8a3.6 3.6 0 1 1-3.2-3.6" />
        <path d="M13.8 3.6c.3 2.7 2 4.4 4.7 4.7" />
      </>
    ),
  },
  {
    label: 'Kinsco on Substack',
    href: 'https://substack.com/@kinsco',
    icon: (
      <>
        <path d="M5 4.8h14" />
        <path d="M5 9.7h14" />
        <path d="M5 14.6v5.9l7-3.4 7 3.4v-5.9z" />
      </>
    ),
  },
];

/*
 * The mascot straddles the rule, legs dangling over it. The artwork carries its own
 * segment of the rule, interrupted where the legs sit in front of it, and is cropped
 * to that segment's exact extent — the asset's left edge is where the line starts and
 * its right edge is where it ends. The CSS rule runs leftward from the image, so the
 * two meet without anything aligned by eye.
 *
 * The asset is generated at 2× (90×64) with its drawn line 3px thick, so at the 32px
 * display height below the line renders at 1.5px and matches the CSS rule it joins. The
 * line sits on asset row 46 — deliberately even, so it lands on a whole pixel at display
 * size; an odd row put it on a half pixel and the CSS rule visibly stepped off it.
 * Resizing the mascot means regenerating the asset, not just changing these numbers.
 */
const RULE_PX = 1.5;
const MASCOT_HEIGHT = 32;
const MASCOT_WIDTH = 45;
const RULE_TOP = (46 / 64) * MASCOT_HEIGHT;

// The rule spans the icon row plus a little breathing room, rather than the full page
// width. The mascot's own drawn segment is part of that total, so the CSS piece only
// covers the remainder.
// Rendered at the viewBox's own 24 units so the strokeWidth below is exactly that many
// pixels on screen — any other render size would scale the stroke off its nominal value.
const ICON_PX = 24;
const ICON_GAP = 22;
const ICONS_WIDTH = ICON_PX * 3 + ICON_GAP * 2;
const RULE_WIDTH = ICONS_WIDTH + 38;

export default function Footer() {
  return (
    // Pages carry their own bottom padding, so this only needs to add a little more.
    <footer style={{ marginTop: 20, paddingBottom: 36 }}>
      <style>{`
        .footer-social { color: ${RED}; display: block; line-height: 0; }
        .footer-social:hover { color: ${DARK_RED}; }
      `}</style>

      <div style={{ position: 'relative', height: MASCOT_HEIGHT }}>
        <div
          style={{
            position: 'absolute',
            right: MASCOT_WIDTH,
            width: RULE_WIDTH - MASCOT_WIDTH,
            top: RULE_TOP,
            borderTop: `${RULE_PX}px solid ${RED}`,
          }}
        />
        {/*
          unoptimized on purpose: the asset's line is positioned to the exact pixel row,
          and letting the image pipeline re-encode it to some other width resamples that
          line — which both softened the strokes and knocked the join out of alignment
          with the CSS rule. At 2× the 90×64 asset maps 1:1 onto the 45×32 box anyway.
        */}
        <Image
          src="/mascot-on-rule.webp"
          alt=""
          width={90}
          height={64}
          unoptimized
          style={{ position: 'absolute', right: 0, top: 0, width: MASCOT_WIDTH, height: MASCOT_HEIGHT }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: ICON_GAP,
          paddingTop: 8,
        }}
      >
        {LINKS.map((link) => (
          <a
            key={link.href}
            className="footer-social"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
          >
            <svg
              width={ICON_PX}
              height={ICON_PX}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={RULE_PX}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {link.icon}
            </svg>
          </a>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 14 }}>
        {/* Weight and tracking left unset so this inherits the global Helvetica defaults. */}
        <Link href="/feedback" style={{ fontSize: 14 }}>
          Contact Us
        </Link>
      </div>
    </footer>
  );
}
