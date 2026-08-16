import { SOCIAL_ICON_PX, SOCIAL_LINKS, SocialIcon, socialInkWidth } from '@/components/layout/socialLinks';

/** Ink-edge to ink-edge, from a platform's name to the next platform's mark. */
const GAP_BETWEEN_LINKS = 26;
/** Ink-edge to ink-edge, from a mark to its own name. */
const GAP_ICON_TO_NAME = 9;

/**
 * Rides in the left half of the Contact form's submit row (see ContactForm's `aside`), so
 * it lines up with the Send button rather than sitting in a band of its own. It's also the
 * reason /townhall/contact hides the site footer (see Footer) — the footer carries the
 * same three links, and repeating them a few hundred pixels apart would read as a mistake.
 */
export default function FollowRow() {
  return (
    // No margins of its own: the row it sits in supplies the spacing, and it's left aligned
    // with the headings and form boxes above and below — the page has one text edge.
    <div>
      <p style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.3, margin: '0 0 16px' }}>Follow us here:</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: GAP_BETWEEN_LINKS, flexWrap: 'wrap' }}>
        {SOCIAL_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.ariaLabel}
            style={{ display: 'inline-flex', alignItems: 'center', gap: GAP_ICON_TO_NAME, fontSize: 17, lineHeight: 1 }}
          >
            {/* Same mark as the footer, at its nominal 24px so the strokes stay 1.5px, and
                drawn in currentColor so glyph and name darken together on hover.

                Every gap in this row is measured between what you can actually see, not
                between box edges. SocialIcon centres each mark in its box, so the leftover
                empty space is the same on both sides — the negative margin below pulls it
                out of the layout, leaving the flex gaps to space the drawings themselves.
                Rendering at exactly SOCIAL_ICON_PX makes one viewBox unit one pixel, which
                is what lets a viewBox measurement be used here as a pixel margin. */}
            <SocialIcon link={link} style={{ margin: `0 ${(socialInkWidth(link) - SOCIAL_ICON_PX) / 2}px` }} />
            {link.name}
          </a>
        ))}
      </div>
    </div>
  );
}
