import Image from 'next/image';
import Link from 'next/link';
import { RED } from '@/lib/theme';

/**
 * The desk is one background image; the four clickable things are separate PNGs
 * laid on top of it, each its own layer in the original artwork so it can be
 * animated on its own.
 *
 * `spot` is the piece's box as a percentage of the stage. Every layer was exported on the same 
 * 2000x1251 canvas, and each `spot` is where that layer's ink sat on it, so the scene 
 * reassembles exactly as drawn. 
 *
 * `bobDelay` staggers the idle animation so they don't bob in lockstep.
 */
const HOTSPOTS = [
  {
    href: '/townhall/artifacts',
    label: 'Menu',
    src: '/townhall-papers.webp',
    width: 477,
    height: 328,
    spot: { left: '35.15%', top: '47.40%', width: '23.85%' },
    bobDelay: '0s',
  },
  {
    href: '/townhall/about',
    label: 'About Us',
    src: '/townhall-mascot.webp',
    width: 325,
    height: 386,
    spot: { left: '38.85%', top: '13.83%', width: '16.25%' },
    bobDelay: '0.35s',
  },
  {
    href: '/townhall/contact',
    label: 'Contact Us',
    src: '/townhall-phone.webp',
    width: 310,
    height: 364,
    spot: { left: '64.80%', top: '35.81%', width: '15.50%' },
    bobDelay: '0.7s',
  },
  {
    href: '/townhall/feedback',
    label: 'Feedback',
    src: '/townhall-box.webp',
    width: 338,
    height: 245,
    spot: { left: '18.55%', top: '35.33%', width: '16.90%' },
    bobDelay: '1.05s',
  },
];

/**
 * The underlined words in the speech bubble. The bubble is painted into the desk
 * background, so these are invisible boxes laid over it — measured from the
 * underline strokes themselves. They need an explicit height: with no content of
 * their own they would otherwise collapse to nothing and be unclickable.
 */
const WORDS = [
  { href: '/townhall/artifacts', label: 'Menu', spot: { left: '71.80%', top: '12.31%', width: '4.95%', height: '2.72%' } },
  { href: '/townhall/contact', label: 'Contact Info', spot: { left: '57.20%', top: '15.11%', width: '9.85%', height: '2.72%' } },
  { href: '/townhall/about', label: 'About Us', spot: { left: '67.10%', top: '15.11%', width: '7.40%', height: '2.72%' } },
  { href: '/townhall/feedback', label: 'Suggestion', spot: { left: '69.10%', top: '17.99%', width: '8.80%', height: '2.72%' } },
];

export default function TownhallPage() {
  return (
    <div style={{ padding: '24px 32px 72px' }}>
      <style>{`
        /* "th-" is just a prefix for this page's classes (town hall) — plain CSS,
           no library involved. The stage carries the artwork's own ratio, so the
           percentage boxes above stay registered to what's drawn. */
        .th-stage { position: relative; width: 100%; max-width: 1200px; margin: 0 auto; aspect-ratio: 2000 / 1251; }

        .th-hotspot { position: absolute; display: block; transition: transform .2s ease; }
        .th-hotspot:hover { transform: scale(1.05); }

        /* Keyframes for the bob. Full cycle 1.3s; 50% is the top of the arc. It sits
           on the inner span, not the link: an animation on transform outranks a
           :hover rule for the same property, so on one element the hover would be
           ignored. Split across two, they compose. */

        .th-bob { display: block; animation: th-bob 1.3s ease-in-out infinite; }
        @keyframes th-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-1.5%); }
        }

        /* The underline is already painted into the desk image. Add faint wash on hover.*/
        .th-word { position: absolute; display: block; border-radius: 5px; transition: background .15s ease; }
        .th-word:hover { background: oklch(0.489 0.178 25 / 0.12); }
        .th-hotspot:focus-visible, .th-word:focus-visible { outline: 3px solid ${RED}; outline-offset: 4px; border-radius: 5px; }

        @media (prefers-reduced-motion: reduce) {
          .th-bob { animation: none; }
        }
      `}</style>

      <div className="th-stage">
        <Image
          src="/townhall-desk.webp"
          alt="The Kinsco town hall front desk"
          fill
          priority
          sizes="(max-width: 1200px) 100vw, 1200px"
          style={{ objectFit: 'contain' }}
        />

        {HOTSPOTS.map((h) => (
          <Link key={h.href} href={h.href} aria-label={h.label} className="th-hotspot" style={h.spot}>
            <span className="th-bob" style={{ animationDelay: h.bobDelay }}>
              <Image
                src={h.src}
                alt=""
                width={h.width}
                height={h.height}
                sizes="(max-width: 1200px) 25vw, 300px"
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </span>
          </Link>
        ))}

        {/* After the icons in the DOM, so a word wins a click where the two overlap. */}
        {WORDS.map((w) => (
          <Link key={`word-${w.label}`} href={w.href} aria-label={w.label} className="th-word" style={w.spot} />
        ))}
      </div>
    </div>
  );
}
