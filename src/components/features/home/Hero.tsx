'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CREAM } from '@/lib/theme';
import Clouds from './Clouds';

const HELD_COOKIES = [
  '/photo-dalgona.webp',
  '/photo-mangostickyrice.webp',
  '/photo-coconutbun.webp',
  '/photo-matchastrawberry.webp',
  '/photo-CarrotFigBun.webp',
  '/photo-orangetamarind.webp',
  '/photo-pandancoconutbun.webp',
  '/photo-stickytoffeebun.webp',
  '/photo-turonbun.webp',
  '/photo-turoncookie.webp',
  '/photo-ubebun.webp',
  '/photo-adobocookie.webp',
  '/photo-bikocookie.webp',
  '/photo-blackcoco.webp',
  '/photo-chocolatechip.webp',
  '/photo-friedcurrybun.webp',
  '/photo-japanesecurrybun.webp',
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
        src="/kinsco-wordmark.webp"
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
          <Image
            src="/mascot-clean.webp"
            alt="Kinsco mascot"
            width={764}
            height={1200}
            priority
            sizes="(max-width: 700px) 34vw, 240px"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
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
            {/*
              All 17 render at once for the crossfade, so they all download on first
              paint. `sizes` is what keeps that affordable — the cookie is ~44% of a
              240px-max frame, so each is served at ~200px rather than its full width.
            */}
            {HELD_COOKIES.map((src, i) => (
              <Image
                key={src}
                src={src}
                alt=""
                fill
                sizes="200px"
                style={{
                  objectFit: 'contain',
                  opacity: i === active ? 1 : 0,
                  transition: 'opacity 0.3s ease',
                }}
              />
            ))}
          </div>
          <Image src="/mascot-arms.webp" alt="" fill sizes="(max-width: 700px) 34vw, 240px" style={{ objectFit: 'fill' }} />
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
            borderRight: '3px solid oklch(0.489 0.178 25)',
            borderBottom: '3px solid oklch(0.489 0.178 25)',
            transform: 'rotate(45deg)',
          }}
        />
      </a>
      </div>
    </section>
  );
}
