import Image from 'next/image';
import Link from 'next/link';
import { RED, DARK_RED, PAGE_MAX, NAV_LABEL } from '@/lib/theme';

/**
 * The buildings sit on a fixed 16:9 "stage" and are placed by percentage, so the
 * whole town scales as one picture instead of reflowing. `left`/`bottom` put the
 * building's bottom-left corner; `width` is a share of the stage width, and the
 * height follows from the artwork's own ratio.
 *
 * Order matters: later entries paint on top, so front-row buildings go last.
 */

// Images for the buildings
// const: declares a variable. Three ways exist in JS — var (old, avoid), let (can be reassigned), const (cannot be reassigned).
// BUILDINGS points at an array of objects. const freezes the name, not the contents

const BUILDINGS = [
  {
    href: '/cookie-factory', 
    label: 'CREATE YOUR OWN COOKIE', 
    src: '/building-lab.webp',
    width: 3606, 
    height: 4876, 
    spot: { left: '4%', bottom: '55%', width: '20%' },
    // The cookies float off to the right of the chimneys, so the label looks off center. Fix by moving it left
    labelShift: '-8.7%',
  },
  {
    href: '/townhall',
    label: 'ABOUT US // CONTACT', 
    src: '/building-townhall.webp',
    width: 4585, 
    height: 3640, 
    spot: { left: '10%', bottom: '4%', width: '24%' },
    labelShift: '-1.7%',
  }, 
  {
    href: '/events',
    label: 'EVENTS // PRE-ORDERS',
    src: '/building-cafe.webp',
    width: 3717,
    height: 3620,
    spot: { left: '40%', bottom: '36%', width: '24%' },
    labelShift: '-1.3%',
  },
  {
    // Was '/about', which has never existed — this building 404'd. Now the same place the
    // nav's Account item goes.
    href: '/account',
    label: 'ACCOUNT // ORDER HISTORY',
    src: '/building-home.webp',
    width: 4960,
    height: 4596,
    spot: { left: '72%', bottom: '5%', width: '26%' },
  },
];

// React components are functions that take input and return description of UI. Can be re-run
export default function TownPage() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0 96px' }}>
      <style>{`
        /* The stage fills the shared column rather than capping itself at some width of
           its own, so the town is as wide as the event cards and the Creations grid. */
        .town-stage { position: relative; width: 100%; max-width: ${PAGE_MAX}px; aspect-ratio: 16 / 9; }
        .town-building {
          position: absolute;
          display: block;
          text-decoration: none;
          color: ${RED};
          transition: transform .25s ease, color .25s ease;
        }
        .town-building:hover { transform: translateY(-6px); color: ${DARK_RED}; }
        /* The type here is NAV_LABEL, shared with the top nav's links — see src/lib/theme.ts.
           This is the original of that style; the nav follows it. */
        .town-label {
          display: block;
          margin-top: 10px;
          text-align: center;
          font-size: ${NAV_LABEL.fontSize};
          font-weight: ${NAV_LABEL.fontWeight};
          letter-spacing: ${NAV_LABEL.letterSpacing};
          line-height: ${NAV_LABEL.lineHeight};
        }

        /* Under ~700px the scattered layout is too small to read, so stack it. */
        @media (max-width: 700px) {
          .town-stage { aspect-ratio: auto; display: grid; gap: 44px; max-width: 300px; }
          .town-building { position: static !important; width: 100% !important; }
        }
      `}</style>

      <div className="town-stage">
        {BUILDINGS.map((b) => (
          <Link key={b.href} href={b.href} className="town-building" style={b.spot}>
            <Image
              src={b.src}
              alt=""
              width={b.width}
              height={b.height}
              sizes="(max-width: 700px) 300px, 350px"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
            <span className="town-label"

            /* Shift labels under buildings */
            style={{ transform: `translateX(${b.labelShift})` }}> 
              {b.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}