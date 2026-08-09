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
  top: string;
  duration: string;
  delay: string;
  opacity: number;
  variant: CloudVariant;
}

const CLOUD_CONFIGS: CloudConfig[] = [
  { size: 150, top: '10%', duration: '75s', delay: '-8s', opacity: 0.8, variant: 'a' },
  { size: 100, top: '22%', duration: '55s', delay: '-40s', opacity: 0.65, variant: 'b' },
  { size: 190, top: '68%', duration: '95s', delay: '-60s', opacity: 0.7, variant: 'a' },
  { size: 120, top: '80%', duration: '65s', delay: '-20s', opacity: 0.6, variant: 'b' },
];

const MIN_TOP_PCT = 4;
const MAX_TOP_PCT = 86;

function randomTop() {
  return `${(MIN_TOP_PCT + Math.random() * (MAX_TOP_PCT - MIN_TOP_PCT)).toFixed(1)}%`;
}

function FloatingCloud({ size, top, duration, delay, opacity, variant }: CloudConfig) {
  // Starts at the configured `top` (deterministic, so server/client markup match on
  // first paint) and only re-randomizes on each animationiteration — which fires the
  // instant the cloud is back off-screen at the left edge, so the height change is
  // never visible mid-flight.
  const [currentTop, setCurrentTop] = useState(top);

  return (
    <div
      style={{
        position: 'absolute',
        top: currentTop,
        left: 0,
        opacity,
        animation: `cloud-drift ${duration} linear infinite`,
        animationDelay: delay,
      }}
      onAnimationIteration={() => setCurrentTop(randomTop())}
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

const PADDING_FRACTION = 0.06; // small buffer around the measured element so the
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
 * behind the home hero's content. Masked out entirely wherever the wordmark, mascot,
 * or the scroll link/caret actually render — measured live via refs rather than
 * guessed, since their exact position/size depends on viewport width. Callers must
 * give sibling content a higher z-index — this component's root is pinned to zIndex
 * 0. Purely cosmetic, so hidden from screen readers and never intercepts clicks. */
export default function Clouds({ wordmarkRef, scrollRef, mascotRef }: CloudsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [excludeRects, setExcludeRects] = useState<ExcludeRect[]>([]);
  const maskId = useId();

  useEffect(() => {
    function measure() {
      const container = containerRef.current;
      const wordmark = wordmarkRef.current;
      const scroll = scrollRef.current;
      const mascot = mascotRef.current;
      if (!container || !wordmark || !scroll || !mascot) return;
      setExcludeRects([
        measureRelative(container, wordmark),
        measureRelative(container, scroll),
        measureRelative(container, mascot),
      ]);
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
        mask: excludeRects.length ? `url(#${maskId})` : undefined,
        WebkitMask: excludeRects.length ? `url(#${maskId})` : undefined,
      }}
      aria-hidden="true"
    >
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <mask id={maskId} maskContentUnits="objectBoundingBox">
          <rect x={0} y={0} width={1} height={1} fill="white" />
          {excludeRects.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.width} height={r.height} fill="black" />
          ))}
        </mask>
      </svg>

      <svg
        width={90}
        height={90}
        viewBox="0 0 100 100"
        fill="none"
        style={{ position: 'absolute', top: '8%', right: '6%', opacity: 0.75 }}
      >
        <circle cx="50" cy="50" r="42" stroke={RED} strokeWidth={5} fill={CREAM} />
      </svg>
      {CLOUD_CONFIGS.map((cloud, i) => (
        <FloatingCloud key={i} {...cloud} />
      ))}
    </div>
  );
}
