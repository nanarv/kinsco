import Image from 'next/image';
import { SOCIAL_LINKS } from '@/components/layout/socialLinks';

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
      <div style={{ display: 'flex', alignItems: 'center', gap: 26, flexWrap: 'wrap' }}>
        {SOCIAL_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.ariaLabel}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontSize: 17, lineHeight: 1 }}
          >
            {/* The badge is drawn art, so it keeps its own red while the name beside it
                takes the global a:hover darkening — the pair is the link either way. */}
            <Image src={link.badge} alt="" width={96} height={96} style={{ width: 30, height: 30 }} />
            {link.name}
          </a>
        ))}
      </div>
    </div>
  );
}
