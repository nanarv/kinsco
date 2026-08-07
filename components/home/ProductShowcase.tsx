import { asset } from '@/lib/asset';

export default function ProductShowcase() {
  return (
    <>
      <div style={{ padding: '0 44px 40px' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/product-lineup.png')}
          alt="Kinsco lineup"
          style={{ display: 'block', width: '100%', maxWidth: 1180, margin: '0 auto' }}
        />
      </div>
      <div style={{ padding: '0 44px 72px' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/cookies-stools.png')}
          alt="Mango Sticky Rice Cookie and Rhubarb White Chocolate Cookie"
          style={{ display: 'block', width: '100%', maxWidth: 760, margin: '0 auto' }}
        />
      </div>
    </>
  );
}
