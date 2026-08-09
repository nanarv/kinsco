'use client';

import { useEffect, useRef, useState } from 'react';
import { CREAM } from '@/lib/theme';
import Clouds from './Clouds';

const HELD_COOKIES = [
  '/photo-dalgona.png',
  '/photo-mangostickyrice.png',
  '/photo-coconutbun.png',
  '/photo-matchastrawberry.png',
  '/photo-CarrotFigBun.png',
  '/photo-orangetamarind.png',
  '/photo-pandancoconutbun.png',
  '/photo-stickytoffeebun.png',
  '/photo-turonbun.png',
  '/photo-turoncookie.png',
  '/photo-ubebun.png',
  '/photo-adobocookie.png',
  '/photo-bikocookie.png',
  '/photo-blackcoco.png',
  '/photo-chocolatechip.png',
  '/photo-friedcurrybun.png',
  '/photo-japanesecurrybun.png',
];

const COOKIE_INTERVAL_MS = 1000;

export default function Hero() {
  const [held, setHeld] = useState(0);
  const wordmarkRef = useRef<HTMLImageElement>(null);
  const scrollRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setHeld((h) => h + 1), COOKIE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const active = held % HELD_COOKIES.length;

  return (
    <section
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 36,
        padding: '0 44px',
      }}
    >
      <Clouds wordmarkRef={wordmarkRef} scrollRef={scrollRef} />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 36, transform: 'translateY(-6vh)' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={wordmarkRef}
        src="/kinsco-wordmark.png"
        alt="Kinsco"
        style={{ width: 'min(434.6px, 64.17vw)', height: 'auto', display: 'block' }}
      />

      {/*
        mascot-clean.png/mascot-arms.png (910x1430 source files) have the character's
        legs cut off with a stray artifact mark right at the bottom edge of the PNG
        itself — not a CSS clipping bug. Cropping the visible frame to ~90% of the
        natural height hides that artifact above the fold, so it reads as an
        intentional crop. The inner wrapper keeps its natural (uncropped) size so
        the held-cookie window/arms overlay stay aligned to the original artwork.
      */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: 'min(240px, 34vw, 30vh)',
          height: 'calc(min(240px, 34vw, 30vh) * 1.414)',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot-clean.png" alt="Kinsco mascot" style={{ width: '100%', display: 'block' }} />
          <div
            style={{
              position: 'absolute',
              left: '19%',
              top: '24%',
              width: '62%',
              height: '38%',
              background: CREAM,
              borderRadius: '50%',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '24%',
              top: '30%',
              width: '44%',
              aspectRatio: '1 / 1',
              transform: 'scale(1.3)',
            }}
          >
            {HELD_COOKIES.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  opacity: i === active ? 1 : 0,
                  transition: 'opacity 0.3s ease',
                }}
              />
            ))}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mascot-arms.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
        </div>
      </div>

      <a
        ref={scrollRef}
        href="#build"
        style={{
          position: 'relative',
          zIndex: 1,
          textDecoration: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          fontSize: 15,
          fontWeight: 500,
          letterSpacing: 1.5,
          transform: 'translateY(5vh)',
        }}
      >
        SCROLL
        <span
          style={{
            display: 'block',
            width: 14,
            height: 14,
            borderRight: '3px solid oklch(0.42 0.15 28)',
            borderBottom: '3px solid oklch(0.42 0.15 28)',
            transform: 'rotate(45deg)',
          }}
        />
      </a>
      </div>
    </section>
  );
}
