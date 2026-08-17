'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RED, DARK_RED, EDGE_INSET_LEFT, EDGE_INSET_RIGHT, UI_SIZE, UI_TEXT } from '@/lib/theme';
import { SOCIAL_ICON_PX, SOCIAL_LINKS, SOCIAL_STROKE, SocialIcon } from './socialLinks';

/*
 * Routes that carry these links themselves and so don't want them twice. The check lives
 * here rather than in the layout because a server layout can't see the pathname — this is
 * the only reason the footer is a client component.
 */
const ROUTES_WITHOUT_FOOTER = ['/townhall/contact'];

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
const RULE_PX = SOCIAL_STROKE;
const MASCOT_HEIGHT = 32;
const MASCOT_WIDTH = 45;
const RULE_TOP = (46 / 64) * MASCOT_HEIGHT;

// The rule spans the icon row plus a little breathing room, rather than the full page
// width. The mascot's own drawn segment is part of that total, so the CSS piece only
// covers the remainder.
const ICON_GAP = 22;
const ICONS_WIDTH = SOCIAL_ICON_PX * SOCIAL_LINKS.length + ICON_GAP * (SOCIAL_LINKS.length - 1);
const RULE_WIDTH = ICONS_WIDTH + 38;

export default function Footer() {
  const pathname = usePathname();
  if (ROUTES_WITHOUT_FOOTER.includes(pathname)) return null;

  return (
    /*
      Pages carry their own bottom padding, so this only needs to add a little more.

      It sits outside the page container (see src/app/layout.tsx) and ends EDGE_INSET_RIGHT
      from the window, the same as the top nav — so the site's two rails line up with each
      other rather than with the text column between them. Nothing in here is left-aligned, so
      the left padding only matters as a floor on a very narrow window.
    */
    <footer style={{ marginTop: 20, paddingBottom: 36, paddingLeft: EDGE_INSET_LEFT, paddingRight: EDGE_INSET_RIGHT }}>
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
        {SOCIAL_LINKS.map((link) => (
          <a
            key={link.href}
            className="footer-social"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.ariaLabel}
          >
            <SocialIcon link={link} />
          </a>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 14 }}>
        {/* The same treatment as the nav at the other end of the page, a couple of steps down
            in size — it's the quiet end. */}
        <Link href="/townhall/contact" style={{ fontSize: UI_SIZE.footer, ...UI_TEXT }}>
          Contact Us
        </Link>
      </div>
    </footer>
  );
}
