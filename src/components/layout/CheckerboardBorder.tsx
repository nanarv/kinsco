import { RED } from '@/lib/theme';

const checkerBg = {
  backgroundImage: `linear-gradient(45deg, ${RED} 25%, transparent 25%, transparent 75%, ${RED} 75%), linear-gradient(45deg, ${RED} 25%, transparent 25%, transparent 75%, ${RED} 75%)`,
  backgroundSize: '42px 42px',
  backgroundPosition: '0 0, 21px 21px',
} as const;

export default function CheckerboardBorder() {
  return (
    <>
      <div
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          width: 63,
          zIndex: 30,
          pointerEvents: 'none',
          ...checkerBg,
        }}
      />
      <div
        style={{
          position: 'fixed',
          right: 0,
          top: 0,
          bottom: 0,
          width: 63,
          zIndex: 30,
          pointerEvents: 'none',
          ...checkerBg,
        }}
      />
    </>
  );
}
