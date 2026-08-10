'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { RED, CREAM } from '@/lib/theme';

/**
 * The "n" of the wordmark is an arch with a knob — it doubles as a door.
 *
 * The artwork ships as two pieces exported from the logo:
 *   wordmark-no-n.webp   — the wordmark with the "n" knocked out
 *   wordmark-n-door.webp — the "n" glyph alone, used as the hinged panel
 *
 * Every offset below is a percentage of the wordmark image box (2460x650), so
 * the door stays registered to the letterform at any width. Don't swap in a
 * differently-cropped wordmark without re-measuring these.
 */
const DOOR = {
  /** lit opening behind the panel — the "n" counter */
  opening: { left: '34.76%', top: '36.31%', width: '10.81%', height: '61.69%' },
  /** the hinged "n" glyph, pivoting on its left stem */
  panel: { left: '31.75%', top: '25.85%', width: '16.83%' },
  /** knob, positioned within the panel so it swings with the door */
  knob: { left: '59.95%', top: '55.6%', width: '16.9%' },
  /** the doorway's center, used as the zoom origin */
  origin: '40.2% 67.2%',
} as const;

/** TopNav's rendered height: a 48px logo plus its 16px vertical padding. */
const NAV_HEIGHT = 80;

const OPEN_TO_ZOOM_MS = 420;
const ZOOM_TO_TOWN_MS = 1400;

type Phase = 'closed' | 'open' | 'zoom';

export default function DoorEntrance() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('closed');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    // The zoom hands off to /town mid-animation, so have it ready to paint.
    router.prefetch('/town');
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, [router]);

  function enter() {
    if (phase !== 'closed') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push('/town');
      return;
    }

    setPhase('open');
    timers.current.push(setTimeout(() => setPhase('zoom'), OPEN_TO_ZOOM_MS));
    timers.current.push(setTimeout(() => router.push('/town'), ZOOM_TO_TOWN_MS));
  }

  const opened = phase !== 'closed';
  const zoomed = phase === 'zoom';

  return (
    <section
      style={{
        position: 'relative',
        minHeight: '100vh',
        // The nav renders above this section, which would push the wordmark
        // half a nav below the viewport's true center. The nav is transparent
        // and the wordmark sits nowhere near it, so pull back underneath it.
        marginTop: -NAV_HEIGHT,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Shrink-wraps the wordmark so it alone is what gets centered; the CTA
          hangs off the bottom without pulling the logo above center. */}
      <div style={{ position: 'relative' }}>
      <div
        style={{
          transformOrigin: DOOR.origin,
          transform: zoomed ? 'scale(18)' : 'scale(1)',
          transition: 'transform 1.2s cubic-bezier(.7,0,.3,1)',
        }}
      >
        <div style={{ position: 'relative', width: 'min(620px, 70vw)', perspective: 1400 }}>
          <div
            style={{
              position: 'absolute',
              ...DOOR.opening,
              background: CREAM,
              borderRadius: '50% 50% 0 0 / 33.17% 33.17% 0 0',
              zIndex: 1,
            }}
          />

          <Image
            src="/wordmark-no-n.webp"
            alt="Kinsco"
            width={2460}
            height={650}
            priority
            sizes="(max-width: 886px) 70vw, 620px"
            style={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              height: 'auto',
              display: 'block',
              pointerEvents: 'none',
            }}
          />

          <button
            type="button"
            onClick={enter}
            aria-label="Enter town"
            style={{
              position: 'absolute',
              ...DOOR.panel,
              zIndex: 3,
              padding: 0,
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              transformOrigin: 'left center',
              transform: opened ? 'rotateY(-108deg)' : 'rotateY(0deg)',
              filter: opened ? 'drop-shadow(16px 6px 22px rgba(90,20,20,.22))' : 'none',
              transition: 'transform 1s cubic-bezier(.6,.02,.2,1), filter .8s ease',
            }}
          >
            <Image
              src="/wordmark-n-door.webp"
              alt=""
              width={414}
              height={469}
              priority
              sizes="(max-width: 886px) 12vw, 105px"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
            <span
              style={{
                position: 'absolute',
                ...DOOR.knob,
                aspectRatio: '1 / 1',
                borderRadius: '50%',
                // Theme RED is sampled from the logo artwork, so the knob reads as part of the "n".
                background: RED,
              }}
            />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={enter}
        style={{
          position: 'absolute',
          top: '100%',
          left: '50%',
          transform: 'translateX(-50%)',
          marginTop: 44,
          whiteSpace: 'nowrap',
          border: 'none',
          background: 'none',
          color: RED,
          fontFamily: 'inherit',
          fontSize: 15,
          fontWeight: 500,
          letterSpacing: 1.6,
          cursor: 'pointer',
          opacity: opened ? 0 : 1,
          transition: 'opacity .4s ease',
        }}
      >
        ENTER TOWN
      </button>
      </div>
    </section>
  );
}
