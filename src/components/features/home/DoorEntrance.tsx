'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { RED, CREAM, PAGE_GUTTER } from '@/lib/theme';

/**
 * The "n" of the wordmark is an arch with a knob — it doubles as a door.
 *
 * The artwork ships as three pieces exported from the logo:
 *   wordmark-no-n.webp   — the wordmark with the "n" knocked out
 *   wordmark-n-door.webp — the "n" glyph alone, used as the hinged panel
 *   doorframe.webp       — the same glyph with a threshold across the bottom, the
 *                          doorway left standing once the panel swings away
 *
 * Every offset below is a percentage of the wordmark image box (2460x650), so
 * the door stays registered to the letterform at any width. Don't swap in a
 * differently-cropped wordmark without re-measuring these.
 */
const DOOR = {
  /** lit opening behind the panel — the "n" counter */
  opening: { left: '34.76%', top: '36.31%', width: '10.81%', height: '61.69%' },
  /**
   * The hinged "n" glyph, pivoting on its left stem. doorframe.webp is the same
   * glyph traced from the same export — identical 0.884 aspect, and its inner edge
   * lands on `opening` to within a pixel at native size — so the frame reuses this
   * box rather than carrying a second set of measurements that could drift.
   */
  panel: { left: '31.75%', top: '25.85%', width: '16.83%' },
  /** knob, positioned within the panel so it swings with the door */
  knob: { left: '59.95%', top: '55.6%', width: '16.9%' },
  /** the doorway's center, as a share of the wordmark box — the zoom origin */
  origin: { x: 0.402, y: 0.672 },
} as const;

const FRAME = {
  /** doorframe.webp's own aspect, trimmed to the artwork */
  aspect: 350 / 396,
  /**
   * Where the frame's inner edge sits inside its own box, read off the file's alpha
   * channel. Only used to work out how far to zoom — see zoomToFill.
   */
  inner: { left: 0.18, right: 0.82, top: 0.149, bottom: 0.841 },
} as const;

const OPEN_TO_ZOOM_MS = 420;
const ZOOM_TO_TOWN_MS = 1400;
/** The zoom has to be finished when /town paints, or it visibly cuts off mid-flight. */
const ZOOM_MS = ZOOM_TO_TOWN_MS - OPEN_TO_ZOOM_MS;

const pct = (v: string) => parseFloat(v) / 100;

/**
 * How far to scale so the doorway swallows the viewport — a fixed scale can't, because
 * the wordmark stops growing at 620px while the screen doesn't, so one number is too
 * small on a large display and the frame is still on screen at the handoff.
 *
 * Scaling is about DOOR.origin, so a point d away from it lands d * scale away. Each
 * inner edge of the frame therefore has to out-travel the viewport edge it faces.
 */
function zoomToFill(stage: DOMRect) {
  const frameLeft = stage.left + pct(DOOR.panel.left) * stage.width;
  const frameWidth = pct(DOOR.panel.width) * stage.width;
  const frameTop = stage.top + pct(DOOR.panel.top) * stage.height;
  const frameHeight = frameWidth / FRAME.aspect;

  const originX = stage.left + DOOR.origin.x * stage.width;
  const originY = stage.top + DOOR.origin.y * stage.height;

  const covered = Math.max(
    originX / (originX - (frameLeft + FRAME.inner.left * frameWidth)),
    (window.innerWidth - originX) / (frameLeft + FRAME.inner.right * frameWidth - originX),
    originY / (originY - (frameTop + FRAME.inner.top * frameHeight)),
    (window.innerHeight - originY) / (frameTop + FRAME.inner.bottom * frameHeight - originY),
  );

  // Past "just covered", so subpixel rounding never leaves a red hairline at an edge.
  return covered * 1.08;
}

type Phase = 'closed' | 'open' | 'zoom';

export default function DoorEntrance() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('closed');
  const [zoom, setZoom] = useState(1);
  const stage = useRef<HTMLDivElement>(null);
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

    // Measured now rather than on mount: it depends on the window size, and the window
    // can have been resized since.
    if (stage.current) setZoom(zoomToFill(stage.current.getBoundingClientRect()));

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
        // Claims the leftover column height between nav and footer rather than a fixed
        // 100vh. With a footer below, 100vh overflowed the viewport and pushed the
        // wordmark below centre; this centres it in the space actually available.
        flex: '1 0 auto',
        // Cancels the layout's side gutter for this page only. The zoom below is clipped
        // by this element's overflow, so inside the gutter it would stop 63px short of
        // each edge and leave two strips of page showing at the end of the animation.
        marginInline: -PAGE_GUTTER,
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
          transformOrigin: `${DOOR.origin.x * 100}% ${DOOR.origin.y * 100}%`,
          transform: zoomed ? `scale(${zoom})` : 'scale(1)',
          transition: `transform ${ZOOM_MS}ms cubic-bezier(.7,0,.3,1)`,
        }}
      >
        <div ref={stage} style={{ position: 'relative', width: 'min(620px, 70vw)', perspective: 1400 }}>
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

          {/* The doorway. It sits over the cream so the lit shape becomes the frame's
              own opening, and under the panel so the door swings in front of it.
              Hidden at rest — at rest the "n" is just a letter, and the frame's
              threshold would read as a crossbar through it. It fades in over the
              swing, so the doorway builds itself as the door comes open. */}
          <Image
            src="/doorframe.webp"
            alt=""
            width={350}
            height={396}
            priority
            sizes="(max-width: 886px) 12vw, 105px"
            style={{
              position: 'absolute',
              ...DOOR.panel,
              height: 'auto',
              zIndex: 2,
              display: 'block',
              pointerEvents: 'none',
              opacity: opened ? 1 : 0,
              transition: 'opacity .45s ease',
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
