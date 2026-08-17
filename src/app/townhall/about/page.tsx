import type { Metadata } from 'next';
import Image from 'next/image';
import { RED, TEXT_MEASURE } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'About Us | Kinsco Cafe',
  description: 'Kinsco approaches pastry through the lens of industrial design.',
};

// Real Baskerville ships with macOS/iOS; Windows carries Baskerville Old Face. The
// rest fall back through other transitional serifs rather than pulling a webfont,
// since this stack is used for exactly one line on the site.
const BASKERVILLE = "Baskerville, 'Baskerville Old Face', 'Libre Baskerville', Garamond, Georgia, serif";

// The copy alternates paragraph → illustration all the way down, so the whole page
// is this one list. Illustration widths are the drawings' own proportions, capped so
// the busiest one (the ingredients spread) never outgrows the text column.
const SECTIONS = [
  {
    text: 'Kinsco’s name comes from กิน (kin) — the Thai word for “to eat.” We added “co” for company: company as in friends. Together, it means to eat with company. Kinsco.',
    img: { src: '/about-house.svg', alt: 'The Kinsco mascot inside a house', width: 393, height: 379, max: 240 },
  },
  {
    text: 'At Kinsco, we approach pastry through the lens of industrial design — the intentional creation of products that balance function, form, and experience.',
    img: {
      src: '/about-ingredients.svg',
      alt: 'The mascot surrounded by baking ingredients and tools',
      width: 586,
      height: 427,
      max: 368,
    },
  },
  {
    text: 'In terms of flavor, we take unique dishes from around the world and reconstruct them into pastries. Thai Mango sticky rice becomes a cookie. Japanese curry transforms into a bun. Everything is designed with intention.',
    img: {
      src: '/about-kitchen.svg',
      alt: 'An oven and a shelf of dishes beside the mascot',
      width: 725,
      height: 318,
      max: 432,
    },
  },
  {
    text: 'We started Kinsco because we love the way food creates connections between people. Sharing half a cookie. Passing boxes around. We hope our pastries create experiences that bring people together and spark conversation around the table.',
    img: null,
  },
];

export default function AboutPage() {
  return (
    // Narrower than the shared column on purpose: this page is one long read, so it caps
    // itself at the prose measure and centres inside the column. Nothing horizontal beyond
    // that — the gutter is the layout's job.
    <div style={{ maxWidth: TEXT_MEASURE, margin: '0 auto', padding: '38px 0 96px', color: RED }}>
      {SECTIONS.map((section) => (
        <section key={section.img?.src ?? 'closing'}>
          {/*
            letterSpacing is left unset — this still follows the site-wide Helvetica
            tracking. lineHeight is the one override: the global calc(1em - 5px) default
            is tuned for short single-line UI text (buttons, nav, badges) and goes below
            Helvetica's natural single-line height on text this size, so wrapped
            paragraphs like this one need their own readable value instead.
          */}
          <p style={{ fontSize: 19, lineHeight: 1.35, margin: 0 }}>{section.text}</p>
          {section.img && (
            <div style={{ display: 'flex', justifyContent: 'center', margin: '35px 0 45px' }}>
              <Image
                src={section.img.src}
                alt={section.img.alt}
                width={section.img.width}
                height={section.img.height}
                style={{ width: '100%', maxWidth: section.img.max, height: 'auto' }}
              />
            </div>
          )}
        </section>
      ))}

      {/* Not Helvetica, so it opts out of the global tracking/leading tuned for that stack. */}
      <p
        style={{
          fontFamily: BASKERVILLE,
          fontStyle: 'italic',
          fontSize: 17,
          letterSpacing: 'normal',
          lineHeight: 1.3,
          margin: '27px 0 0',
        }}
      >
        &ldquo;Pastries designed to be special.&rdquo;
      </p>
    </div>
  );
}
