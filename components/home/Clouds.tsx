import { RED } from '@/lib/theme';

// Single puffy 3-lobe outline, no fill — matches the line-drawing reference exactly
// (flat bottom, ascending bumps left to right).
const CLOUD_PATH =
  'M15 85 C15 70 28 62 40 65 C40 45 60 30 82 35 C88 15 115 8 138 22 ' +
  'C158 15 180 28 178 48 C195 50 198 68 182 78 C182 85 178 85 175 85 Z';

function CloudSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 0.5} viewBox="0 0 200 100" fill="none" aria-hidden="true">
      <path d={CLOUD_PATH} stroke={RED} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface CloudInstance {
  size: number;
  top: string;
  duration: string;
  delay: string;
  opacity: number;
}

const CLOUD_INSTANCES: CloudInstance[] = [
  { size: 150, top: '10%', duration: '75s', delay: '-8s', opacity: 0.8 },
  { size: 100, top: '22%', duration: '55s', delay: '-40s', opacity: 0.65 },
  { size: 190, top: '68%', duration: '95s', delay: '-60s', opacity: 0.7 },
  { size: 120, top: '80%', duration: '65s', delay: '-20s', opacity: 0.6 },
];

/** Decorative, non-interactive: drifting line-drawing clouds + a fixed sun, sitting
 * behind the wordmark/mascot in the home hero. Purely cosmetic, so hidden from
 * screen readers and never intercepts clicks. */
export default function Clouds() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }} aria-hidden="true">
      <svg
        width={90}
        height={90}
        viewBox="0 0 100 100"
        fill="none"
        style={{ position: 'absolute', top: '8%', right: '6%', opacity: 0.75 }}
      >
        <circle cx="50" cy="50" r="42" stroke={RED} strokeWidth={5} />
      </svg>
      {CLOUD_INSTANCES.map((cloud, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: cloud.top,
            left: 0,
            opacity: cloud.opacity,
            animation: `cloud-drift ${cloud.duration} linear infinite`,
            animationDelay: cloud.delay,
          }}
        >
          <CloudSvg size={cloud.size} />
        </div>
      ))}
    </div>
  );
}
