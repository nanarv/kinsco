'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BASES, MIXINS, TOPPINGS, MAX_MIXINS, summaryText } from '@/lib/cookie-catalog';
import { RED, DARK_RED, CREAM } from '@/lib/theme';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const HIGHLIGHT_WORDS = ['base', 'mix-in', 'topping'];
const HIGHLIGHT_INTERVAL_MS = 1400;

export default function CookieBuilder() {
  const [baseId, setBaseId] = useState('matcha');
  const [mixinIds, setMixinIds] = useState<string[]>(['mochi']);
  const [toppingId, setToppingId] = useState('strawberry');
  const [highlightIndex, setHighlightIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setHighlightIndex((i) => (i + 1) % HIGHLIGHT_WORDS.length), HIGHLIGHT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const [cookieName, setCookieName] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const previewRef = useRef<HTMLDivElement>(null);

  function toggleMixin(id: string) {
    setMixinIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_MIXINS) return prev;
      return [...prev, id];
    });
  }

  async function handleSave() {
    if (!cookieName.trim() || !creatorName.trim() || !previewRef.current) return;
    setSaveState('saving');
    try {
      const { toPng } = await import('html-to-image');
      const imageDataUrl = await toPng(previewRef.current, { pixelRatio: 2 });

      const res = await fetch('/api/cookies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cookieName: cookieName.trim(),
          creatorName: creatorName.trim(),
          baseId,
          mixinIds,
          toppingId,
          imageDataUrl,
          website,
        }),
      });

      if (!res.ok) throw new Error('Save failed');
      setSaveState('saved');
    } catch (err) {
      console.error(err);
      setSaveState('error');
    }
  }

  const canSave = cookieName.trim().length > 0 && creatorName.trim().length > 0;

  return (
    <section id="build" style={{ position: 'relative', padding: '40px 44px 90px' }}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src="/ic-whisk.png" alt="" style={{ position: 'absolute', left: '3%', top: 90, width: 82, zIndex: 0 }} />
      <img
        src="/ic-rollingpin.png"
        alt=""
        style={{ position: 'absolute', left: '2%', top: 470, width: 150, zIndex: 0 }}
      />
      <img src="/ic-milk.png" alt="" style={{ position: 'absolute', right: '4%', top: 110, width: 70, zIndex: 0 }} />
      <img src="/ic-eggs.png" alt="" style={{ position: 'absolute', right: '3%', top: 480, width: 128, zIndex: 0 }} />
      {/* eslint-enable @next/next/no-img-element */}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          margin: '8px 0 4px',
        }}
      >
        <svg viewBox="-40 -110 1080 420" style={{ width: 'min(880px, 84%)', display: 'block' }}>
          <path id="archTop" d="M60 280 A 440 290 0 0 1 940 280" fill="none" />
          <text
            style={{ fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif', fontWeight: 700, fontSize: 66, letterSpacing: -1 }}
            fill={RED}
          >
            <textPath href="#archTop" startOffset="50%" textAnchor="middle">
              Build your own cookie
            </textPath>
          </text>
          <path id="archSub" d="M170 210 A 340 180 0 0 1 830 210" fill="none" />
          <text style={{ fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif', fontWeight: 500, fontSize: 30 }} fill={RED}>
            <textPath href="#archSub" startOffset="50%" textAnchor="middle">
              <tspan>Pick a </tspan>
              <tspan
                fill={highlightIndex === 0 ? CREAM : RED}
                stroke={highlightIndex === 0 ? DARK_RED : 'none'}
                strokeWidth={highlightIndex === 0 ? 9 : 0}
                strokeLinejoin="round"
                paintOrder="stroke fill"
                style={{ transition: 'stroke-width 0.35s ease, fill 0.35s ease' }}
              >
                base
              </tspan>
              <tspan>, </tspan>
              <tspan
                fill={highlightIndex === 1 ? CREAM : RED}
                stroke={highlightIndex === 1 ? DARK_RED : 'none'}
                strokeWidth={highlightIndex === 1 ? 9 : 0}
                strokeLinejoin="round"
                paintOrder="stroke fill"
                style={{ transition: 'stroke-width 0.35s ease, fill 0.35s ease' }}
              >
                mix-in
              </tspan>
              <tspan>, and </tspan>
              <tspan
                fill={highlightIndex === 2 ? CREAM : RED}
                stroke={highlightIndex === 2 ? DARK_RED : 'none'}
                strokeWidth={highlightIndex === 2 ? 9 : 0}
                strokeLinejoin="round"
                paintOrder="stroke fill"
                style={{ transition: 'stroke-width 0.35s ease, fill 0.35s ease' }}
              >
                topping
              </tspan>
              <tspan>.</tspan>
            </textPath>
          </text>
        </svg>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/mascot-counter.png"
        alt=""
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'block',
          width: 'min(450px, 36%)',
          margin: '-150px auto 40px',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          gap: 48,
          alignItems: 'center',
          maxWidth: 1180,
          margin: '0 auto',
        }}
      >
        <div style={{ justifySelf: 'end', width: '100%', maxWidth: 280 }}>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>BASE</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {BASES.map((b) => {
              const active = b.id === baseId;
              return (
                <button
                  key={b.id}
                  onClick={() => setBaseId(b.id)}
                  style={{
                    padding: '13px 20px',
                    borderRadius: 100,
                    textAlign: 'left',
                    border: `3px solid ${RED}`,
                    background: active ? RED : 'transparent',
                    color: active ? CREAM : RED,
                    fontSize: 17,
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'background 0.2s ease, color 0.2s ease',
                  }}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
        </div>

        <div ref={previewRef} style={{ position: 'relative', width: 380, height: 380 }}>
          {BASES.map((b) => (
            <div
              key={b.id}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${b.src})`,
                backgroundSize: 'contain',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: b.id === baseId ? 1 : 0,
                transition: 'opacity 0.3s ease',
                pointerEvents: 'none',
              }}
            />
          ))}
          <div
            style={{
              position: 'absolute',
              inset: -14,
              border: `3px solid ${RED}`,
              borderRadius: '50%',
              pointerEvents: 'none',
            }}
          />
          {[...MIXINS, ...TOPPINGS].flatMap((m) => {
            const active = mixinIds.includes(m.id) || toppingId === m.id;
            return m.pieces.map((p, i) => (
              <div
                key={`${m.id}-${i}`}
                style={{
                  position: 'absolute',
                  left: `calc(50% + ${p.dx}px)`,
                  top: `calc(50% + ${p.dy}px)`,
                  width: p.size,
                  height: p.size,
                  backgroundImage: `url(${m.src})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  transform: `translate(-50%, -50%) scale(${active ? 1 : 0.4})`,
                  opacity: active ? 1 : 0,
                  pointerEvents: 'none',
                  filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.28)) saturate(1.15) contrast(1.06)',
                  transition:
                    'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.25s ease, filter 0.25s ease',
                }}
              />
            ));
          })}
        </div>

        <div style={{ justifySelf: 'start', width: '100%', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>MIX-INS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {MIXINS.map((m) => {
                const active = mixinIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={() => toggleMixin(m.id)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 100,
                      border: `3px solid ${RED}`,
                      background: active ? RED : 'transparent',
                      color: active ? CREAM : RED,
                      fontSize: 15,
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'background 0.2s ease, color 0.2s ease',
                    }}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>TOPPING</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TOPPINGS.map((t) => {
                const active = t.id === toppingId;
                return (
                  <button
                    key={t.id}
                    onClick={() => setToppingId(t.id)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 100,
                      border: `3px solid ${RED}`,
                      background: active ? RED : 'transparent',
                      color: active ? CREAM : RED,
                      fontSize: 15,
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'background 0.2s ease, color 0.2s ease',
                    }}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 44, position: 'relative', zIndex: 1 }}>
        <div
          style={{
            display: 'inline-block',
            border: `3px solid ${RED}`,
            borderRadius: 100,
            padding: '14px 34px',
            fontSize: 18,
            fontWeight: 500,
          }}
        >
          {summaryText(baseId, mixinIds, toppingId)}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          marginTop: 28,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {saveState === 'saved' ? (
          <div style={{ fontSize: 17, fontWeight: 500 }}>
            Saved!{' '}
            <Link href="/gallery" style={{ textDecoration: 'underline' }}>
              View it in the Gallery &rarr;
            </Link>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <input
                type="text"
                placeholder="Name your cookie"
                value={cookieName}
                onChange={(e) => setCookieName(e.target.value)}
                maxLength={60}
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
              <input
                type="text"
                placeholder="Your name"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                maxLength={40}
                style={{
                  padding: '12px 18px',
                  borderRadius: 100,
                  border: `2px solid ${RED}`,
                  background: 'transparent',
                  color: RED,
                  fontSize: 15,
                  width: 160,
                }}
              />
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }}
                aria-hidden="true"
              />
            </div>
            <button
              onClick={handleSave}
              disabled={!canSave || saveState === 'saving'}
              style={{
                padding: '14px 34px',
                borderRadius: 100,
                border: `3px solid ${RED}`,
                background: canSave ? RED : 'transparent',
                color: canSave ? CREAM : RED,
                fontSize: 16,
                fontWeight: 500,
                cursor: canSave ? 'pointer' : 'not-allowed',
                opacity: saveState === 'saving' ? 0.6 : 1,
              }}
            >
              {saveState === 'saving' ? 'Saving...' : 'Save to Gallery'}
            </button>
            {saveState === 'error' && (
              <div style={{ fontSize: 14, color: RED }}>Something went wrong &mdash; please try again.</div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
