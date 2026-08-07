import { RED } from '@/lib/theme';
import { MENU_ITEMS } from '@/lib/cookie-catalog';
import { asset } from '@/lib/asset';

export default function MenuSection() {
  return (
    <section id="menu" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'stretch' }}>
      <div style={{ position: 'relative', minWidth: 0, width: '100%', minHeight: 900, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset('/menu-photo.png')}
            alt="Kinsco pastries"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      </div>
      <div style={{ minWidth: 0, padding: '80px 64px' }}>
        <div
          style={{
            display: 'inline-block',
            border: `3px solid ${RED}`,
            borderRadius: 14,
            padding: '8px 26px',
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 2,
            marginBottom: 48,
          }}
        >
          MENU
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 40, maxWidth: 520 }}>
          {MENU_ITEMS.map((item) => (
            <div key={item.name}>
              <div style={{ fontSize: 27, fontWeight: 500, letterSpacing: -0.3 }}>{item.name}</div>
              <div style={{ fontSize: 17, lineHeight: 1.35, marginTop: 6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
