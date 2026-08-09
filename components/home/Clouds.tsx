'use client';

import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { RED, CREAM } from '@/lib/theme';

// Two distinct puffy outlines, no fill — matching the line-drawing reference.
const CLOUD_PATH_A =
  'M15 85 C15 70 28 62 40 65 C40 45 60 30 82 35 C88 15 115 8 138 22 ' +
  'C158 15 180 28 178 48 C195 50 198 68 182 78 C182 85 178 85 175 85 Z';
const CLOUD_PATH_B =
  'M20 85 C20 65 40 55 55 62 C60 35 95 20 125 35 C150 25 180 35 180 58 ' +
  'C195 60 195 80 178 85 Z';

type CloudVariant = 'a' | 'b';

function CloudSvg({ size, variant }: { size: number; variant: CloudVariant }) {
  return (
    <svg width={size} height={size * 0.5} viewBox="0 0 200 100" fill="none" aria-hidden="true">
      <path
        d={variant === 'a' ? CLOUD_PATH_A : CLOUD_PATH_B}
        stroke={RED}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CloudConfig {
  size: number;
  top: number; // percent, must already sit in a safe zone (above the wordmark or
  // below the mascot) for the default/no-JS-yet render
  duration: string;
  delay: string;
  opacity: number;
  variant: CloudVariant;
}

const CLOUD_CONFIGS: CloudConfig[] = [
  { size: 130, top: 4, duration: '75s', delay: '-8s', opacity: 0.8, variant: 'a' },
  { size: 90, top: 8, duration: '55s', delay: '-40s', opacity: 0.65, variant: 'b' },
  { size: 170, top: 90, duration: '95s', delay: '-60s', opacity: 0.7, variant: 'a' },
  { size: 110, top: 94, duration: '65s', delay: '-20s', opacity: 0.6, variant: 'b' },
];

const MIN_TOP_PCT = 2;
const MAX_TOP_PCT = 97;
const BAND_BUFFER_PCT = 3;

// The forbidden vertical band (as a fraction 0-100 of the clouds container's height)
// spanning from the top of the wordmark to the bottom of the mascot.
interface ForbiddenBand {
  start: number;
  end: number;
}

/** Picks a random top % strictly above `band.start` or strictly below `band.end`
 * (weighted by how much room each side has), so a cloud never needs to cross the
 * wordmark/mascot column at all — avoids the "pops in/out" look of masking a cloud
 * mid-flight. Falls back to the full range if the band isn't measured yet. */
function randomTop(band: ForbiddenBand | null): number {
  if (!band) return MIN_TOP_PCT + Math.random() * (MAX_TOP_PCT - MIN_TOP_PCT);

  const aboveEnd = Math.max(MIN_TOP_PCT, band.start - BAND_BUFFER_PCT);
  const belowStart = Math.min(MAX_TOP_PCT, band.end + BAND_BUFFER_PCT);
  const aboveRange = Math.max(0, aboveEnd - MIN_TOP_PCT);
  const belowRange = Math.max(0, MAX_TOP_PCT - belowStart);
  const total = aboveRange + belowRange;
  if (total <= 0) return MIN_TOP_PCT;

  const pick = Math.random() * total;
  return pick < aboveRange ? MIN_TOP_PCT + pick : belowStart + (pick - aboveRange);
}

function isInBand(top: number, band: ForbiddenBand | null): boolean {
  return !!band && top > band.start - BAND_BUFFER_PCT && top < band.end + BAND_BUFFER_PCT;
}

function FloatingCloud({ size, top, duration, delay, opacity, variant, band }: CloudConfig & { band: ForbiddenBand | null }) {
  // Starts at the configured `top` (deterministic, so server/client markup match on
  // first paint) and only changes client-side afterward — either once the measured
  // band reveals the initial position was actually unsafe for this viewport, or on
  // each animationiteration (which fires the instant the cloud is back off-screen at
  // the left edge, so the change is never visible mid-flight).
  const [currentTop, setCurrentTop] = useState(top);
  // Adjusting state in response to a changed prop, done during render rather than in
  // an effect (React's recommended pattern for this — avoids an extra render pass).
  const [lastBand, setLastBand] = useState(band);
  if (band !== lastBand) {
    setLastBand(band);
    if (isInBand(currentTop, band)) setCurrentTop(randomTop(band));
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: `${currentTop}%`,
        left: 0,
        opacity,
        animation: `cloud-drift ${duration} linear infinite`,
        animationDelay: delay,
      }}
      onAnimationIteration={() => setCurrentTop(randomTop(band))}
    >
      <CloudSvg size={size} variant={variant} />
    </div>
  );
}

// Fractional (0-1) rect relative to the clouds container's own box — feeds directly
// into an SVG mask's objectBoundingBox coordinate space.
interface ExcludeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PADDING_FRACTION = 0.15; // small buffer around the measured element so the
// exclusion doesn't hug its edge pixel-for-pixel

function measureRelative(container: HTMLElement, target: HTMLElement): ExcludeRect {
  const c = container.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  const padX = (t.width / c.width) * PADDING_FRACTION;
  const padY = (t.height / c.height) * PADDING_FRACTION;
  return {
    x: (t.left - c.left) / c.width - padX,
    y: (t.top - c.top) / c.height - padY,
    width: t.width / c.width + padX * 2,
    height: t.height / c.height + padY * 2,
  };
}

interface CloudsProps {
  wordmarkRef: RefObject<HTMLElement | null>;
  scrollRef: RefObject<HTMLElement | null>;
  mascotRef: RefObject<HTMLElement | null>;
}

/** Decorative, non-interactive: drifting line-drawing clouds + a fixed sun, sitting
 * behind the home hero's content. Clouds are only ever positioned above the wordmark
 * or below the mascot (never in between), so they never need to cross that column at
 * all — measured live via refs since the exact split point depends on viewport width.
 * The scroll link/caret sits within the "below mascot" zone but is much narrower, so
 * it still gets its own precise mask rather than a full vertical band. Callers must
 * give sibling content a higher z-index — this component's root is pinned to zIndex
 * 0. Purely cosmetic, so hidden from screen readers and never intercepts clicks. */
export default function Clouds({ wordmarkRef, scrollRef, mascotRef }: CloudsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollRect, setScrollRect] = useState<ExcludeRect | null>(null);
  const [band, setBand] = useState<ForbiddenBand | null>(null);
  const maskId = useId();

  useEffect(() => {
    function measure() {
      const container = containerRef.current;
      const wordmark = wordmarkRef.current;
      const scroll = scrollRef.current;
      const mascot = mascotRef.current;
      if (!container || !wordmark || !scroll || !mascot) return;

      const c = container.getBoundingClientRect();
      const w = wordmark.getBoundingClientRect();
      const m = mascot.getBoundingClientRect();
      setBand({
        start: ((w.top - c.top) / c.height) * 100,
        end: ((m.bottom - c.top) / c.height) * 100,
      });
      setScrollRect(measureRelative(container, scroll));
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [wordmarkRef, scrollRef, mascotRef]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        mask: scrollRect ? `url(#${maskId})` : undefined,
        WebkitMask: scrollRect ? `url(#${maskId})` : undefined,
      }}
      aria-hidden="true"
    >
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <mask id={maskId} maskContentUnits="objectBoundingBox">
          <rect x={0} y={0} width={1} height={1} fill="white" />
          {scrollRect && <rect x={scrollRect.x} y={scrollRect.y} width={scrollRect.width} height={scrollRect.height} fill="black" />}
        </mask>
      </svg>

      <svg
        width={90}
        height={90}
        viewBox="0 0 100 100"
        fill="none"
        style={{ position: 'absolute', top: '8%', right: '6%', opacity: 0.75, zIndex: 1 }}
      >
        <circle cx="50" cy="50" r="42" stroke={RED} strokeWidth={5} fill={CREAM} />
      </svg>
      {CLOUD_CONFIGS.map((cloud, i) => (
        <FloatingCloud key={i} {...cloud} band={band} />
      ))}
    </div>
  );
}
