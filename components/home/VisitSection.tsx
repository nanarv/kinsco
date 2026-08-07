import { RED, CREAM } from '@/lib/theme';

export default function VisitSection() {
  return (
    <section id="visit" style={{ background: RED, color: CREAM, padding: '80px 44px' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 20 }}>VISIT</div>
          <div style={{ fontSize: 20, lineHeight: 1.9 }}>
            <div>Pickup &mdash; order ahead, ready in-store</div>
            <div>Delivery &mdash; Chicago, same day</div>
            <div>Hours &mdash; Thu&ndash;Sun, 11:00 AM &ndash; 5:00 PM</div>
          </div>
        </div>
        <div id="story">
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 20 }}>STORY</div>
          <p style={{ fontSize: 20, lineHeight: 1.6, margin: 0, maxWidth: 480 }}>
            Baked in small batches in Chicago. Pastries designed to be special.
          </p>
        </div>
      </div>
    </section>
  );
}
