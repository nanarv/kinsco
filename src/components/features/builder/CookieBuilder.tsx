'use client';

import { useLayoutEffect, useRef, useState, useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import {
  BASES,
  MIXINS,
  TOPPINGS,
  MAX_MIXINS,
  findBase,
  findMixinFamily,
  findTopping,
  resolveArt,
  summaryText,
  type Selection,
  type FlavorFamily,
} from '@/lib/cookie-catalog';
import { RED, DARK_RED, CREAM } from '@/lib/theme';
import { saveCookie } from '@/lib/localGallery';
import { renderCookiePng } from '@/lib/renderCookieImage';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type Step = 1 | 2 | 3;
type PieceKind = 'mixin' | 'topping';

const HIGHLIGHT_WORD_COUNT = 3;
const HIGHLIGHT_INTERVAL_MS = 1500;
const HIGHLIGHT_PAD_X = 6;
const HIGHLIGHT_ABOVE = 24;
const HIGHLIGHT_BELOW = 9;
const MAX_PIECES_PER_FAMILY = 6;

interface WordRect {
  midX: number;
  midY: number;
  rotationDeg: number;
  width: number;
}

interface PlacedPiece {
  id: string;
  kind: PieceKind;
  familyId: string;
  dx: number;
  dy: number;
  size: number;
}

const STEP_LABELS: Record<Step, string> = { 1: 'Base', 2: 'Mix-ins', 3: 'Topping' };

// A plain "+" text glyph is not reliably centered within its own font metrics —
// small enough to be visible inside a 26px circle button. An SVG guarantees
// pixel-exact centering regardless of font/browser.
function PlusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" style={{ display: 'block' }}>
      <line x1="6" y1="1" x2="6" y2="11" stroke={RED} strokeWidth="2" strokeLinecap="round" />
      <line x1="1" y1="6" x2="11" y2="6" stroke={RED} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function CookieBuilder() {
  const [step, setStep] = useState<Step>(1);

  const [baseSelection, setBaseSelection] = useState<Selection | null>(null);
  const [mixinSelections, setMixinSelections] = useState<Selection[]>([]);
  const [toppingSelection, setToppingSelection] = useState<Selection | null>(null);
  const [focusedMixinId, setFocusedMixinId] = useState<string | null>(null);

  // Individually placed, draggable pieces on the cookie — separate from
  // mixinSelections/toppingSelection (which track *which flavors* are chosen).
  // Selecting a flavor seeds its default piece positions here; users can then
  // drag any piece around or add extra copies of an already-selected flavor.
  const [placedPieces, setPlacedPieces] = useState<PlacedPiece[]>([]);
  const draggingPieceId = useRef<string | null>(null);

  const [highlightIndex, setHighlightIndex] = useState(0);
  const [wordRects, setWordRects] = useState<(WordRect | null)[]>([null, null, null]);
  const wordRefs = useRef<(SVGTSpanElement | null)[]>([null, null, null]);

  // Marker highlight is a real <rect>, not a text-stroke, so it reads as a
  // rectangular highlighter mark rather than a blob hugging the letterforms.
  // getBBox() alone would give an axis-aligned box that ignores the curve's tilt,
  // so instead we read the actual per-character rotation/position the browser
  // computed for text-on-a-path (getRotationOfChar/getStartPositionOfChar) and
  // rotate the rect to match the word's true angle along the arc.
  useLayoutEffect(() => {
    const rects = wordRefs.current.map((el) => {
      if (!el) return null;
      try {
        const len = el.textContent?.length ?? 0;
        if (len === 0) return null;
        const start = el.getStartPositionOfChar(0);
        const end = el.getEndPositionOfChar(len - 1);
        const rotationDeg = el.getRotationOfChar(Math.min(Math.floor(len / 2), len - 1));
        const midX = (start.x + end.x) / 2;
        const midY = (start.y + end.y) / 2;
        const width = Math.hypot(end.x - start.x, end.y - start.y);
        if (!Number.isFinite(midX) || !Number.isFinite(midY) || !Number.isFinite(rotationDeg)) return null;
        return { midX, midY, rotationDeg, width };
      } catch {
        return null;
      }
    });
    setWordRects(rects);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setHighlightIndex((i) => (i + 1) % HIGHLIGHT_WORD_COUNT), HIGHLIGHT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const activeRect = wordRects[highlightIndex];

  const [cookieName, setCookieName] = useState('');
  const [creatorName, setCreatorName] = useState('');
  // Decorative only, matching the Cookie Check mockup's "we'll email you" line —
  // this feature has no backend/email delivery, so the value is never sent anywhere.
  const [email, setEmail] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);

  function goToStep(s: Step) {
    if (s >= 2 && !baseSelection) return; // locked until a base is chosen
    setStep(s);
  }

  function selectBase(familyId: string) {
    setBaseSelection({ familyId, variantId: 'classic' });
  }

  function setBaseVariant(variantId: string) {
    setBaseSelection((prev) => (prev ? { ...prev, variantId } : prev));
  }

  function seedPieces(kind: PieceKind, familyId: string, family: FlavorFamily) {
    const seeded: PlacedPiece[] = family.pieces.map((p) => ({
      id: crypto.randomUUID(),
      kind,
      familyId,
      dx: p.dx,
      dy: p.dy,
      size: p.size,
    }));
    setPlacedPieces((prev) => [...prev.filter((piece) => !(piece.kind === kind && piece.familyId === familyId)), ...seeded]);
  }

  function clearPieces(kind: PieceKind, familyId: string) {
    setPlacedPieces((prev) => prev.filter((piece) => !(piece.kind === kind && piece.familyId === familyId)));
  }

  function toggleMixin(familyId: string) {
    const exists = mixinSelections.some((s) => s.familyId === familyId);
    if (exists) {
      setMixinSelections((prev) => prev.filter((s) => s.familyId !== familyId));
      clearPieces('mixin', familyId);
    } else {
      if (mixinSelections.length >= MAX_MIXINS) return;
      setMixinSelections((prev) => [...prev, { familyId, variantId: 'classic' }]);
      const family = findMixinFamily(familyId);
      if (family) seedPieces('mixin', familyId, family);
    }
    setFocusedMixinId(familyId);
  }

  function setMixinVariant(familyId: string, variantId: string) {
    setMixinSelections((prev) => prev.map((s) => (s.familyId === familyId ? { ...s, variantId } : s)));
  }

  function selectTopping(familyId: string) {
    if (toppingSelection) clearPieces('topping', toppingSelection.familyId);
    setToppingSelection({ familyId, variantId: 'classic' });
    const family = findTopping(familyId);
    if (family && familyId !== 'none') seedPieces('topping', familyId, family);
  }

  /** Adds one more copy of an already-selected flavor's piece at a randomized offset,
   * which the user can then drag into place. */
  function addPieceInstance(kind: PieceKind, familyId: string) {
    const family = kind === 'mixin' ? findMixinFamily(familyId) : findTopping(familyId);
    if (!family || family.pieces.length === 0) return;
    const existingCount = placedPieces.filter((p) => p.kind === kind && p.familyId === familyId).length;
    if (existingCount >= MAX_PIECES_PER_FAMILY) return;
    const template = family.pieces[existingCount % family.pieces.length];
    const angle = Math.random() * Math.PI * 2;
    const radius = 40 + Math.random() * 60;
    const newPiece: PlacedPiece = {
      id: crypto.randomUUID(),
      kind,
      familyId,
      dx: Math.round(template.dx + Math.cos(angle) * radius),
      dy: Math.round(template.dy + Math.sin(angle) * radius),
      size: template.size,
    };
    setPlacedPieces((prev) => [...prev, newPiece]);
  }

  function handlePiecePointerDown(e: ReactPointerEvent, pieceId: string) {
    e.preventDefault();
    e.stopPropagation();
    draggingPieceId.current = pieceId;
    const startX = e.clientX;
    const startY = e.clientY;
    const piece = placedPieces.find((p) => p.id === pieceId);
    if (!piece) return;
    const startDx = piece.dx;
    const startDy = piece.dy;

    function onMove(ev: PointerEvent) {
      if (draggingPieceId.current !== pieceId) return;
      const deltaX = ev.clientX - startX;
      const deltaY = ev.clientY - startY;
      setPlacedPieces((prev) =>
        prev.map((p) => (p.id === pieceId ? { ...p, dx: startDx + deltaX, dy: startDy + deltaY } : p)),
      );
    }
    function onUp() {
      draggingPieceId.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function setToppingVariant(variantId: string) {
    setToppingSelection((prev) => (prev ? { ...prev, variantId } : prev));
  }

  async function handleSave() {
    if (!cookieName.trim() || !creatorName.trim() || !baseSelection) return;
    setSaveState('saving');
    setSaveError(null);
    try {
      const pieces = placedPieces.map((piece) => {
        const sel =
          piece.kind === 'mixin'
            ? mixinSelections.find((s) => s.familyId === piece.familyId)
            : toppingSelection?.familyId === piece.familyId
              ? toppingSelection
              : null;
        return { kind: piece.kind, familyId: piece.familyId, variantId: sel?.variantId ?? 'classic', dx: piece.dx, dy: piece.dy, size: piece.size };
      });
      const imageDataUrl = await renderCookiePng(baseSelection, pieces);

      saveCookie({
        cookieName: cookieName.trim(),
        creatorName: creatorName.trim(),
        base: baseSelection,
        mixins: mixinSelections,
        topping: toppingSelection,
        imageDataUrl,
      });

      setSaveState('saved');
    } catch (err) {
      console.error(err);
      const isQuotaError = err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22);
      setSaveError(
        isQuotaError
          ? "Your browser's local storage is full — try removing a few saved cookies first."
          : err instanceof Error
            ? err.message
            : 'Unknown error.',
      );
      setSaveState('error');
    }
  }

  const canSave = cookieName.trim().length > 0 && creatorName.trim().length > 0 && !!baseSelection;

  // Which family's palette is showing on the right, for the current step.
  let focusedFamily: FlavorFamily | null = null;
  let focusedVariantId = 'classic';
  if (step === 1 && baseSelection) {
    focusedFamily = findBase(baseSelection.familyId) ?? null;
    focusedVariantId = baseSelection.variantId;
  } else if (step === 2 && focusedMixinId) {
    const sel = mixinSelections.find((s) => s.familyId === focusedMixinId);
    if (sel) {
      focusedFamily = findMixinFamily(focusedMixinId) ?? null;
      focusedVariantId = sel.variantId;
    }
  } else if (step === 3 && toppingSelection && toppingSelection.familyId !== 'none') {
    focusedFamily = findTopping(toppingSelection.familyId) ?? null;
    focusedVariantId = toppingSelection.variantId;
  }

  function handleVariantPick(variantId: string) {
    if (step === 1) setBaseVariant(variantId);
    else if (step === 2 && focusedMixinId) setMixinVariant(focusedMixinId, variantId);
    else if (step === 3) setToppingVariant(variantId);
  }

  return (
    <section id="build" style={{ position: 'relative', padding: '40px 44px 90px' }}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src="/ic-whisk-new.webp" alt="" style={{ position: 'absolute', left: 'calc(3% + 8px)', top: 90, width: 93, zIndex: 0 }} />
      <img
        src="/ic-rollingpin-new.webp"
        alt=""
        style={{ position: 'absolute', left: 'calc(2% + 8px)', top: 400, width: 122, zIndex: 0 }}
      />
      <img src="/ic-milk-new.webp" alt="" style={{ position: 'absolute', right: 'calc(4% + 20px)', top: 110, width: 57, zIndex: 0 }} />
      <img src="/ic-eggs-new.webp" alt="" style={{ position: 'absolute', right: 'calc(3% + 80px)', top: 450, width: 85, zIndex: 0 }} />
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
          {activeRect && (
            <rect
              x={-(activeRect.width / 2 + HIGHLIGHT_PAD_X)}
              y={-HIGHLIGHT_ABOVE}
              width={activeRect.width + HIGHLIGHT_PAD_X * 2}
              height={HIGHLIGHT_ABOVE + HIGHLIGHT_BELOW}
              rx={4}
              fill={DARK_RED}
              transform={`translate(${activeRect.midX} ${activeRect.midY}) rotate(${activeRect.rotationDeg})`}
              style={{ transition: 'transform 0.4s ease, width 0.4s ease, x 0.4s ease' }}
            />
          )}
          <text style={{ fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif', fontWeight: 500, fontSize: 30 }} fill={RED}>
            <textPath href="#archSub" startOffset="50%" textAnchor="middle">
              <tspan>Pick a </tspan>
              <tspan
                ref={(el) => { wordRefs.current[0] = el; }}
                fill={highlightIndex === 0 ? CREAM : RED}
                style={{ transition: 'fill 0.4s ease' }}
              >
                base
              </tspan>
              <tspan>, </tspan>
              <tspan
                ref={(el) => { wordRefs.current[1] = el; }}
                fill={highlightIndex === 1 ? CREAM : RED}
                style={{ transition: 'fill 0.4s ease' }}
              >
                mix-in
              </tspan>
              <tspan>, and </tspan>
              <tspan
                ref={(el) => { wordRefs.current[2] = el; }}
                fill={highlightIndex === 2 ? CREAM : RED}
                style={{ transition: 'fill 0.4s ease' }}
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
        src="/mascot-counter.webp"
        alt=""
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'block',
          width: 'min(436.5px, 34.92%)',
          margin: '-150px auto 40px',
          transform: 'translateX(-5px)',
        }}
      />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginBottom: 32 }}>
        {([1, 2, 3] as Step[]).map((s, i) => {
          const locked = s >= 2 && !baseSelection;
          const active = step === s;
          return (
            <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {i > 0 && <span style={{ opacity: 0.35, fontSize: 13 }}>&middot;</span>}
              <button
                onClick={() => goToStep(s)}
                disabled={locked}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  color: RED,
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  letterSpacing: 1,
                  textDecoration: active ? 'underline' : 'none',
                  textUnderlineOffset: 4,
                  cursor: locked ? 'not-allowed' : 'pointer',
                  opacity: locked ? 0.35 : active ? 1 : 0.6,
                }}
              >
                {s}. {STEP_LABELS[s]}
              </button>
            </span>
          );
        })}
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          gap: 48,
          alignItems: 'start',
          maxWidth: 1180,
          margin: '0 auto',
        }}
      >
        <div style={{ justifySelf: 'end', width: '100%', maxWidth: 280 }}>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>{STEP_LABELS[step].toUpperCase()}</div>
          {step === 2 && placedPieces.some((p) => p.kind === 'mixin') && (
            <div style={{ fontSize: 12, opacity: 0.55, marginTop: -10, marginBottom: 14 }}>Drag pieces to rearrange them</div>
          )}
          {step === 3 && placedPieces.some((p) => p.kind === 'topping') && (
            <div style={{ fontSize: 12, opacity: 0.55, marginTop: -10, marginBottom: 14 }}>Drag pieces to rearrange them</div>
          )}

          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {BASES.map((b) => {
                const active = baseSelection?.familyId === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => selectBase(b.id)}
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
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {MIXINS.map((m) => {
                const active = mixinSelections.some((s) => s.familyId === m.id);
                const pieceCount = placedPieces.filter((p) => p.kind === 'mixin' && p.familyId === m.id).length;
                return (
                  <span key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <button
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
                    {active && pieceCount < MAX_PIECES_PER_FAMILY && (
                      <button
                        onClick={() => addPieceInstance('mixin', m.id)}
                        title={`Add another ${m.name} piece`}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          border: `2px solid ${RED}`,
                          background: 'transparent',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <PlusIcon />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {TOPPINGS.map((t) => {
                const active = toppingSelection?.familyId === t.id;
                const pieceCount = placedPieces.filter((p) => p.kind === 'topping' && p.familyId === t.id).length;
                return (
                  <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <button
                      onClick={() => selectTopping(t.id)}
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
                    {active && t.id !== 'none' && pieceCount < MAX_PIECES_PER_FAMILY && (
                      <button
                        onClick={() => addPieceInstance('topping', t.id)}
                        title={`Add another ${t.name} piece`}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          border: `2px solid ${RED}`,
                          background: 'transparent',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <PlusIcon />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', gap: 20, marginTop: 24, alignItems: 'center' }}>
            {step > 1 && (
              <button
                onClick={() => goToStep((step - 1) as Step)}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  color: RED,
                  fontSize: 14,
                  fontWeight: 500,
                  opacity: 0.7,
                  cursor: 'pointer',
                }}
              >
                &larr; Back
              </button>
            )}
            {step < 3 && (
              <button
                onClick={() => goToStep((step + 1) as Step)}
                disabled={step === 1 && !baseSelection}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  color: RED,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: step === 1 && !baseSelection ? 'not-allowed' : 'pointer',
                  opacity: step === 1 && !baseSelection ? 0.4 : 1,
                }}
              >
                {step === 1 ? 'Add Mix-Ins' : 'Add Toppings'} &rarr;
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div ref={previewRef} style={{ position: 'relative', width: 380, height: 380 }}>
          {BASES.map((b) => {
            const isActive = baseSelection?.familyId === b.id;
            const { filter } = isActive ? resolveArt(b, baseSelection.variantId) : { filter: 'none' };
            return (
              <div
                key={b.id}
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `url(${b.defaultSrc})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  opacity: isActive ? 1 : 0,
                  filter,
                  transition: 'opacity 0.3s ease, filter 0.25s ease',
                  pointerEvents: 'none',
                }}
              />
            );
          })}
          <div
            style={{
              position: 'absolute',
              inset: -14,
              border: `3px solid ${RED}`,
              borderRadius: '50%',
              pointerEvents: 'none',
            }}
          />
          {placedPieces.map((piece) => {
            const family = piece.kind === 'mixin' ? findMixinFamily(piece.familyId) : findTopping(piece.familyId);
            if (!family) return null;
            const sel =
              piece.kind === 'mixin'
                ? mixinSelections.find((s) => s.familyId === piece.familyId)
                : toppingSelection?.familyId === piece.familyId
                  ? toppingSelection
                  : null;
            const { src, filter } = resolveArt(family, sel?.variantId ?? 'classic');
            // "none" is only valid as filter's entire value, not as one function in a
            // list — appending it after drop-shadow()/saturate()/contrast() makes the
            // whole declaration invalid CSS, which browsers silently ignore (keeping
            // whatever filter was previously applied). That's why "Classic" looked
            // like it did nothing. Only append the shade filter when it's real.
            const baseFilter = 'drop-shadow(0 3px 3px rgba(0,0,0,0.28)) saturate(1.15) contrast(1.06)';
            const pieceFilter = filter && filter !== 'none' ? `${baseFilter} ${filter}` : baseFilter;
            return (
              <div
                key={piece.id}
                onPointerDown={(e) => handlePiecePointerDown(e, piece.id)}
                style={{
                  position: 'absolute',
                  left: `calc(50% + ${piece.dx}px)`,
                  top: `calc(50% + ${piece.dy}px)`,
                  width: piece.size,
                  height: piece.size,
                  backgroundImage: `url(${src})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  transform: 'translate(-50%, -50%)',
                  cursor: 'grab',
                  touchAction: 'none',
                  filter: pieceFilter,
                  animation: 'piecePopIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
                  transition: 'filter 0.25s ease',
                }}
              />
            );
          })}
        </div>
        </div>

        <div style={{ justifySelf: 'start', width: '100%', maxWidth: 280 }}>
          {focusedFamily && focusedFamily.variants.length > 0 && (
            <>
              <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, marginBottom: 14 }}>SHADE</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {focusedFamily.variants.map((variant) => {
                  const active = focusedVariantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      onClick={() => handleVariantPick(variant.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      <span
                        style={{
                          display: 'block',
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          background: variant.swatchColor,
                          border: `3px solid ${active ? RED : 'rgba(166,52,42,0.25)'}`,
                          transform: active ? 'scale(1.12)' : 'scale(1)',
                          transition: 'transform 0.2s ease, border-color 0.2s ease',
                        }}
                      />
                      <span style={{ fontSize: 12, color: RED, fontWeight: active ? 700 : 400 }}>{variant.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {baseSelection && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 80, position: 'relative', zIndex: 1 }}>
          <div
            style={{
              width: 'min(600px, 92%)',
              background: CREAM,
              border: `2px solid ${RED}`,
              boxShadow: `6px 7px 0 rgba(166,52,42,0.16)`,
              padding: '16px 22px 18px',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 10,
                background: RED,
                margin: '-16px -22px 0',
                padding: '9px 22px 10px',
              }}
            >
              <span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 24, lineHeight: 1, letterSpacing: 'normal', color: CREAM }}>
                Spec
              </span>
              <span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 24, lineHeight: 1, letterSpacing: 'normal', color: CREAM }}>
                Sheet
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderBottom: `1.5px solid ${RED}`,
                padding: '9px 0 6px',
                gap: 12,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.4, color: RED, flexShrink: 0 }}>YOUR BUILD</span>
              <span style={{ fontSize: 14, fontWeight: 500, textAlign: 'right', color: RED }}>
                {summaryText(baseSelection, mixinSelections, toppingSelection)}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 20, borderBottom: `1.5px solid ${RED}`, padding: '8px 0 5px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: RED, marginBottom: 2 }}>
                  NAME THIS COOKIE
                </label>
                <input
                  type="text"
                  value={cookieName}
                  onChange={(e) => {
                    setCookieName(e.target.value);
                    if (saveState === 'saved') setSaveState('idle');
                  }}
                  maxLength={60}
                  placeholder="The Big Ube"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 15,
                    fontWeight: 500,
                    color: RED,
                    padding: 0,
                  }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: RED, marginBottom: 2 }}>
                  YOUR NAME
                </label>
                <input
                  type="text"
                  value={creatorName}
                  onChange={(e) => {
                    setCreatorName(e.target.value);
                    if (saveState === 'saved') setSaveState('idle');
                  }}
                  maxLength={40}
                  placeholder="First name"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 15,
                    fontWeight: 500,
                    color: RED,
                    padding: 0,
                  }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: RED, marginBottom: 2 }}>
                  EMAIL
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 15,
                    fontWeight: 500,
                    color: RED,
                    padding: 0,
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginTop: 12 }}>
              <div style={{ fontSize: 11, lineHeight: 1.35, color: RED, maxWidth: 220 }}>
                We&apos;ll email you if it gets baked.
              </div>
              <button
                onClick={handleSave}
                disabled={!canSave || saveState === 'saving'}
                style={{
                  padding: '10px 20px',
                  border: `2px solid ${RED}`,
                  background: RED,
                  color: CREAM,
                  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                  fontWeight: 700,
                  fontSize: 12,
                  letterSpacing: 1.4,
                  cursor: canSave && saveState !== 'saving' ? 'pointer' : 'not-allowed',
                  opacity: canSave ? 1 : 0.5,
                  whiteSpace: 'nowrap',
                }}
              >
                {saveState === 'saving' ? 'SAVING...' : saveState === 'saved' ? 'SAVED — THANK YOU' : 'SAVE TO GALLERY'}
              </button>
            </div>

            {saveState === 'error' && (
              <div style={{ fontSize: 12, color: RED, marginTop: 8 }}>{saveError ?? 'Something went wrong — please try again.'}</div>
            )}
            {saveState === 'saved' && (
              <div style={{ fontSize: 12, marginTop: 10 }}>
                <Link href="/gallery" style={{ textDecoration: 'underline', color: RED }}>
                  View it in the Gallery &rarr;
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
