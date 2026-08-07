'use client';

import { useState } from 'react';
import { RED, CREAM } from '@/lib/theme';
import { asset } from '@/lib/asset';

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer style={{ padding: '56px 44px' }}>
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 24,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset('/kinsco-wordmark.png')} alt="Kinsco" style={{ height: 30, display: 'block' }} />
        <a
          href="https://www.instagram.com/kinsco.cafe/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: 'none', fontSize: 16, fontWeight: 500 }}
        >
          Instagram
        </a>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="email"
            placeholder="Email"
            style={{
              padding: '12px 18px',
              borderRadius: 100,
              border: `2px solid ${RED}`,
              background: 'transparent',
              color: RED,
              fontSize: 15,
              width: 200,
            }}
          />
          <button
            onClick={() => setSubscribed(true)}
            style={{
              padding: '12px 24px',
              borderRadius: 100,
              border: `2px solid ${RED}`,
              background: RED,
              color: CREAM,
              fontWeight: 500,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            {subscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>
      </div>
    </footer>
  );
}
