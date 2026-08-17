import Link from 'next/link';
import Image from 'next/image';
import { EDGE_INSET_LEFT, EDGE_INSET_RIGHT, FONT_FAMILY } from '@/lib/theme';
import SiteNav from './SiteNav';

const MASCOT_TOP = 24;
const MASCOT_HEIGHT = 48;

export default function TopNav() {
  return (
    <nav
      style={{
        position: 'relative',
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        // The mascot stays in the flow, so it — not the links — is what sets this bar's
        // height. Deliberately outside the page column: it sits EDGE_INSET_LEFT from the window.
        padding: `${MASCOT_TOP}px 0 16px ${EDGE_INSET_LEFT}px`,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Home is the town (the three areas), not the door screen at `/` —
          visitors shouldn't have to re-open the door to get back. */}
      <Link href="/town" style={{ display: 'block', lineHeight: 0 }}>
        <Image
          src="/bunmascot-crown-thicker.webp"
          alt="Kinsco home"
          width={388}
          height={522}
          priority
          style={{ height: MASCOT_HEIGHT, width: 'auto', display: 'block' }}
        />
      </Link>

      {/*
        The links end EDGE_INSET_RIGHT from the right edge of the window, which the footer matches
        — the two rails of the site's chrome hang off the window, not off the page column.

        Absolutely positioned so it doesn't fight the mascot for the bar's height, and
        pointer-transparent so the stretched empty half can't intercept a click meant for
        the mascot underneath it. SiteNav turns its own pointer events back on.
      */}
      <div
        style={{
          position: 'absolute',
          top: MASCOT_TOP,
          left: 0,
          right: 0,
          height: MASCOT_HEIGHT,
          paddingRight: EDGE_INSET_RIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        <SiteNav />
      </div>
    </nav>
  );
}
