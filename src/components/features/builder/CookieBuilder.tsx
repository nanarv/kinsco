'use client';

import { useLayoutEffect, useRef, useState, useEffect, Fragment, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  BASES,
  MIXINS,
  TOPPINGS,
  MAX_MIXINS,
  findBase,
  findMixinFamily,
  findTopping,
  defaultVariantId,
  resolveArt,
  componentList,
  allergensFor,
  type Selection,
  type FlavorFamily,
} from '@/lib/cookie-catalog';
import { RED, RED_40, DARK_RED, CREAM, FONT_FAMILY } from '@/lib/theme';
import { renderCookiePng } from '@/lib/renderCookieImage';

// "saved" isn't a state here — whether the current build has been saved is derived by
// comparing it against the last saved one, so an edit revives the button on its own.
type SaveState = 'idle' | 'saving' | 'error';
type Step = 1 | 2 | 3;
type PieceKind = 'mixin' | 'topping';

const HIGHLIGHT_WORD_COUNT = 3;
const HIGHLIGHT_INTERVAL_MS = 1500;
const HIGHLIGHT_PAD_X = 6;
const HIGHLIGHT_ABOVE = 24;
const HIGHLIGHT_BELOW = 9;
const MAX_PIECES_PER_FAMILY = 6;

// The interactive preview's coordinate space. Placed pieces store dx/dy/size against
// it, so any smaller rendering of the same cookie scales by this ratio.
const PREVIEW_SIZE = 380;
const SPEC_COOKIE_SIZE = 200;
const SPEC_COOKIE_SCALE = SPEC_COOKIE_SIZE / PREVIEW_SIZE;

// The callout gutter: leader lines are drawn in an SVG spanning the cookie plus this
// gap, ending exactly at the label column's left edge. Fixing that span means the
// lines need no measurement of the fluid label column beside them.
const CALLOUT_GAP = 74;
const CALLOUT_WIDTH = SPEC_COOKIE_SIZE + CALLOUT_GAP;
const CALLOUT_ROW_HEIGHT = 30;
// Horizontal run into each label before the line angles off toward its target.
const CALLOUT_ELBOW = 30;
// Where the base's line lands. Kept in close to the middle so it sits in a gap between
// the pieces, right up against their edges, rather than out on empty dough near the rim.
const BASE_TARGET_RADIUS = 0.46;
const BASE_TARGET_ANGLES = [-42, -18, 18, 42, -66, 66, -90, 90];
// Pieces wider than this get extra anchor points across their area rather than a
// single centre one — the sprinkle toppings are near cookie-sized.
const WIDE_PIECE_SPREAD = 18;
// How far off a wide piece's centre its extra anchors sit, as a fraction of its size —
// small enough that they stay on the art rather than out in its transparent corners.
const WIDE_PIECE_SPREAD_RATIO = 0.2;
const DIAGONALS = [
  [0.75, -0.75],
  [0.75, 0.75],
  [-0.75, 0.75],
  [-0.75, -0.75],
];
// The disc an anchor may land in. Deliberately well inside the cookie's edge: the
// pieces all sit near the middle, so a wider allowance only buys empty dough.
const MAX_ANCHOR_RADIUS = 0.55;

interface Point {
  x: number;
  y: number;
}
const PIECE_BASE_FILTER = 'drop-shadow(0 3px 3px rgba(0,0,0,0.28)) saturate(1.15) contrast(1.06)';

// A spec sheet quotes a measured weight, so this one is derived: the dough plus
// whatever was actually placed on it.
const DOUGH_GRAMS = 72;
const GRAMS_PER_PIECE = 3;

const SPEC_INPUT_STYLE: CSSProperties = {
  width: '100%',
  border: 'none',
  outline: 'none',
  background: 'transparent',
  fontFamily: FONT_FAMILY,
  fontSize: 15,
  fontWeight: 500,
  color: RED,
  padding: 0,
};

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

/** One titled block of the spec sheet: a bold heading over label/value rows, with the
 * labels sharing a column so the values line up down the sheet. */
function SpecSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <>
      <div style={{ fontSize: 14, fontWeight: 700, margin: '15px 0 6px' }}>{title}</div>
      {/* Both columns carry the same lineHeight: the global Helvetica leading is
          calc(1em - 5px), so a value that overrides it while its label doesn't would
          leave the pair sitting on two different baselines. */}
      <div style={{ display: 'grid', gridTemplateColumns: '104px 1fr', rowGap: 2, columnGap: 12, fontSize: 13, lineHeight: 1.35 }}>
        {rows.map(([label, value]) => (
          <Fragment key={label}>
            <div style={{ opacity: 0.72 }}>{label}</div>
            <div>{value}</div>
          </Fragment>
        ))}
      </div>
    </>
  );
}

export default function CookieBuilder() {
  const router = useRouter();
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
  // Optional — saved with the creation so the "we'll email you if it gets baked" line
  // can be honoured later. Nothing sends mail yet, and it's never shown in the gallery.
  const [email, setEmail] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  // Assigned by the database on save (CK-0042), so the sheet's corner reads PENDING
  // until then — a spec sheet with an invented catalog number would be a lie.
  const [sku, setSku] = useState<string | null>(null);

  // Bake is the commit: until it's pressed the spec sheet doesn't exist, so the build
  // steps aren't sharing the screen with a form. It's one-way — once you've seen the
  // sheet, editing the cookie updates it in place rather than snatching it away.
  const [baked, setBaked] = useState(false);
  const specSheetRef = useRef<HTMLDivElement>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const saveInFlight = useRef(false);
  // State, not a ref: the button's label and enabled-ness are derived from it, so a
  // change has to drive a re-render.
  const [savedSignature, setSavedSignature] = useState<string | null>(null);

  /** The sheet is rendered by the same click that scrolls to it, so the scroll waits a
   * frame for it to exist. Pressing Bake again just brings it back into view. */
  function bake() {
    setBaked(true);
    requestAnimationFrame(() => specSheetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function goToStep(s: Step) {
    if (s >= 2 && !baseSelection) return; // locked until a base is chosen
    setStep(s);
  }

  function selectBase(familyId: string) {
    const family = findBase(familyId);
    if (!family) return;
    setBaseSelection({ familyId, variantId: defaultVariantId(family) });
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
      const family = findMixinFamily(familyId);
      if (!family) return;
      setMixinSelections((prev) => [...prev, { familyId, variantId: defaultVariantId(family) }]);
      seedPieces('mixin', familyId, family);
    }
    setFocusedMixinId(familyId);
  }

  function setMixinVariant(familyId: string, variantId: string) {
    setMixinSelections((prev) => prev.map((s) => (s.familyId === familyId ? { ...s, variantId } : s)));
  }

  /** Toggles: a topping is optional, and clicking the selected one again is how you
   * say "none" now that there's no None button to press. */
  function selectTopping(familyId: string) {
    const family = findTopping(familyId);
    if (!family) return;
    if (toppingSelection) clearPieces('topping', toppingSelection.familyId);
    if (toppingSelection?.familyId === familyId) {
      setToppingSelection(null);
      return;
    }
    setToppingSelection({ familyId, variantId: defaultVariantId(family) });
    seedPieces('topping', familyId, family);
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
    // setSaveState is async, so the disabled attribute alone can't stop two clicks
    // landing in the same tick — both would read the old state and POST.
    if (saveInFlight.current) return;
    saveInFlight.current = true;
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
        const family = piece.kind === 'mixin' ? findMixinFamily(piece.familyId) : findTopping(piece.familyId);
        const variantId = sel?.variantId ?? (family ? defaultVariantId(family) : 'classic');
        return { kind: piece.kind, familyId: piece.familyId, variantId, dx: piece.dx, dy: piece.dy, size: piece.size };
      });
      const imageDataUrl = await renderCookiePng(baseSelection, pieces);

      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cookieName: cookieName.trim(),
          creatorName: creatorName.trim(),
          email: email.trim(),
          base: baseSelection,
          mixins: mixinSelections,
          // "None" is a UI affordance for clearing the choice, not a topping to record.
          topping: toppingSelection,
          imageDataUrl,
        }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.error ?? 'Could not save your cookie — please try again.');
      }

      if (typeof body?.sku === 'string') setSku(body.sku);
      setSavedSignature(saveSignature);
      setSaveState('idle');
      // The gallery under the builder is a server component, so re-fetch the route's
      // data to show the cookie that was just saved without a full page reload.
      router.refresh();
    } catch (err) {
      console.error(err);
      setSaveError(err instanceof Error ? err.message : 'Unknown error.');
      setSaveState('error');
    } finally {
      saveInFlight.current = false;
    }
  }

  // Everything a save records. Comparing it against what was last saved is what makes
  // the button go dead after a save and come back to life once the cookie is genuinely
  // different — including edits the name fields don't cover, like dragging a piece.
  const saveSignature = JSON.stringify({
    cookieName: cookieName.trim(),
    creatorName: creatorName.trim(),
    email: email.trim(),
    baseSelection,
    mixinSelections,
    toppingSelection,
    placedPieces,
  });
  const alreadySaved = savedSignature !== null && savedSignature === saveSignature;

  const canSave = cookieName.trim().length > 0 && creatorName.trim().length > 0 && !!baseSelection;

  /** Resolves a placed piece to the art it should render — shared by the interactive
   * preview and the spec sheet's small copy so the two can never drift apart. */
  function pieceArt(piece: PlacedPiece): { src: string; filter: string } | null {
    const family = piece.kind === 'mixin' ? findMixinFamily(piece.familyId) : findTopping(piece.familyId);
    if (!family) return null;
    const sel =
      piece.kind === 'mixin'
        ? mixinSelections.find((s) => s.familyId === piece.familyId)
        : toppingSelection?.familyId === piece.familyId
          ? toppingSelection
          : null;
    const { src, filter } = resolveArt(family, sel?.variantId ?? defaultVariantId(family));
    // "none" is only valid as filter's entire value, not as one function in a list —
    // appending it after drop-shadow()/saturate()/contrast() makes the whole
    // declaration invalid CSS, which browsers silently ignore (keeping whatever filter
    // was previously applied). That's why "Classic" looked like it did nothing.
    return { src, filter: filter !== 'none' ? `${PIECE_BASE_FILTER} ${filter}` : PIECE_BASE_FILTER };
  }

  const specBaseFamily = baseSelection ? findBase(baseSelection.familyId) : undefined;
  const specBaseArt =
    specBaseFamily && baseSelection ? resolveArt(specBaseFamily, baseSelection.variantId) : { src: '', filter: 'none' };

  /** Candidate anchor points for one family's art, in the small cookie's pixel space.
   * A big piece (the sprinkle toppings cover most of the cookie) also offers points
   * spread across its footprint, so two callouts aimed at overlapping art can still
   * land somewhere distinct. */
  function pieceAnchors(kind: PieceKind, familyId: string): Point[] {
    const half = SPEC_COOKIE_SIZE / 2;
    const anchors: Point[] = [];
    for (const piece of placedPieces.filter((p) => p.kind === kind && p.familyId === familyId)) {
      const cx = half + piece.dx * SPEC_COOKIE_SCALE;
      const cy = half + piece.dy * SPEC_COOKIE_SCALE;
      anchors.push({ x: cx, y: cy });
      const spread = piece.size * SPEC_COOKIE_SCALE * WIDE_PIECE_SPREAD_RATIO;
      if (spread > WIDE_PIECE_SPREAD) {
        for (const [ux, uy] of DIAGONALS) anchors.push({ x: cx + ux * spread, y: cy + uy * spread });
      }
    }
    return anchors.filter((a) => Math.hypot(a.x - half, a.y - half) <= half * MAX_ANCHOR_RADIUS);
  }

  /** The base has no piece of its own, so its line lands on bare dough. */
  function baseAnchors(): Point[] {
    const half = SPEC_COOKIE_SIZE / 2;
    return BASE_TARGET_ANGLES.map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return { x: half + Math.cos(rad) * half * BASE_TARGET_RADIUS, y: half + Math.sin(rad) * half * BASE_TARGET_RADIUS };
    });
  }

  function farthestFrom(candidates: Point[], avoid: Point[]): Point {
    let best = candidates[0];
    let bestClearance = -Infinity;
    for (const candidate of candidates) {
      const clearance = avoid.length ? Math.min(...avoid.map((a) => Math.hypot(a.x - candidate.x, a.y - candidate.y))) : Infinity;
      if (clearance > bestClearance) {
        bestClearance = clearance;
        best = candidate;
      }
    }
    return best;
  }

  const cookieCentre: Point = { x: SPEC_COOKIE_SIZE / 2, y: SPEC_COOKIE_SIZE / 2 };
  const pieceCentres: Point[] = placedPieces.map((p) => ({
    x: SPEC_COOKIE_SIZE / 2 + p.dx * SPEC_COOKIE_SCALE,
    y: SPEC_COOKIE_SIZE / 2 + p.dy * SPEC_COOKIE_SCALE,
  }));

  // Anchors are claimed one at a time, each taking the candidate farthest from those
  // already taken, so two callouts never end up pointing at the same spot. The base
  // additionally keeps clear of every piece, since it labels the dough itself.
  const taken: Point[] = [];
  const callouts = componentList(baseSelection, mixinSelections, toppingSelection).map((component) => {
    const candidates = component.kind === 'base' ? baseAnchors() : pieceAnchors(component.kind, component.familyId);
    const avoid = component.kind === 'base' ? [...taken, ...pieceCentres] : taken;
    const target = candidates.length > 0 ? farthestFrom(candidates, avoid) : cookieCentre;
    taken.push(target);
    return { ...component, target };
  });
  // Rows follow the anchors top-to-bottom rather than build order: leader lines that
  // keep their vertical sequence don't cross each other.
  callouts.sort((a, b) => a.target.y - b.target.y);

  const calloutTop = Math.max(0, (SPEC_COOKIE_SIZE - callouts.length * CALLOUT_ROW_HEIGHT) / 2);
  const calloutRowY = (index: number) => calloutTop + index * CALLOUT_ROW_HEIGHT + CALLOUT_ROW_HEIGHT / 2;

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
  } else if (step === 3 && toppingSelection) {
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
                      border: `2px solid ${RED}`,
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
                        border: `2px solid ${RED}`,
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
                        border: `2px solid ${RED}`,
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
                    {active && pieceCount < MAX_PIECES_PER_FAMILY && (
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
            {/* The end of the build, so it's the one filled button here — same weight as
                SAVE TO GALLERY at the foot of the sheet it opens. A topping is optional,
                so nothing but the base gates it. */}
            {step === 3 && (
              <button
                onClick={bake}
                disabled={!baseSelection}
                style={{
                  padding: '10px 26px',
                  borderRadius: 100,
                  border: `2px solid ${RED}`,
                  background: RED,
                  color: CREAM,
                  fontFamily: FONT_FAMILY,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: 0.6,
                  cursor: baseSelection ? 'pointer' : 'not-allowed',
                  opacity: baseSelection ? 1 : 0.4,
                }}
              >
                Bake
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
              border: `2px solid ${RED}`,
              borderRadius: '50%',
              pointerEvents: 'none',
            }}
          />
          {placedPieces.map((piece) => {
            const art = pieceArt(piece);
            if (!art) return null;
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
                  backgroundImage: `url(${art.src})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  transform: 'translate(-50%, -50%)',
                  cursor: 'grab',
                  touchAction: 'none',
                  filter: art.filter,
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

      {baseSelection && baked && (
        <div
          ref={specSheetRef}
          style={{ display: 'flex', justifyContent: 'center', marginTop: 80, position: 'relative', zIndex: 1, scrollMarginTop: 24 }}
        >
          <div
            style={{
              width: 'min(600px, 92%)',
              background: CREAM,
              border: `2px solid ${RED}`,
              boxShadow: `6px 7px 0 rgba(166,52,42,0.16)`,
              padding: '20px 26px 22px',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
              {/* The product name doubles as the sheet's title, the way a real spec sheet
                  heads with the item it documents — so it's typed in place, not in a field. */}
              <input
                type="text"
                value={cookieName}
                onChange={(e) => setCookieName(e.target.value)}
                maxLength={60}
                placeholder="Name this cookie"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontFamily: FONT_FAMILY,
                  fontSize: 23,
                  fontWeight: 500,
                  letterSpacing: -0.5,
                  color: RED,
                  padding: 0,
                }}
              />
              {/* Catalog number, in the corner where a real sheet carries it. Only the
                  saved build's number counts — edit the cookie and it goes back to
                  PENDING, since the next save is a new entry with a new number. */}
              <div style={{ textAlign: 'right', flexShrink: 0, color: RED }}>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.2, opacity: 0.7 }}>SKU</div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 1,
                    marginTop: 2,
                    opacity: alreadySaved && sku ? 1 : 0.45,
                  }}
                >
                  {alreadySaved && sku ? sku : 'PENDING'}
                </div>
              </div>
            </div>

            <div style={{ borderTop: `1px solid ${RED_40}`, margin: '15px 0 17px' }} />

            <div style={{ display: 'flex', alignItems: 'flex-start' }}>
              {/* The cookie and the leader lines share one fixed-width box, so a line
                  can start on a piece and end exactly at the label column's edge. */}
              <div style={{ position: 'relative', width: CALLOUT_WIDTH, height: SPEC_COOKIE_SIZE, flexShrink: 0 }}>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: SPEC_COOKIE_SIZE,
                    height: SPEC_COOKIE_SIZE,
                    backgroundImage: `url(${specBaseArt.src})`,
                    backgroundSize: 'contain',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    filter: specBaseArt.filter,
                  }}
                />
                {placedPieces.map((piece) => {
                  const art = pieceArt(piece);
                  if (!art) return null;
                  return (
                    <div
                      key={piece.id}
                      style={{
                        position: 'absolute',
                        left: SPEC_COOKIE_SIZE / 2 + piece.dx * SPEC_COOKIE_SCALE,
                        top: SPEC_COOKIE_SIZE / 2 + piece.dy * SPEC_COOKIE_SCALE,
                        width: piece.size * SPEC_COOKIE_SCALE,
                        height: piece.size * SPEC_COOKIE_SCALE,
                        backgroundImage: `url(${art.src})`,
                        backgroundSize: 'contain',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        transform: 'translate(-50%, -50%)',
                        filter: art.filter,
                      }}
                    />
                  );
                })}

                {/* Drawn over the art: each line runs from the piece it names, angles
                    across the gutter, then levels out into its label. */}
                <svg
                  width={CALLOUT_WIDTH}
                  height={SPEC_COOKIE_SIZE}
                  style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}
                >
                  {callouts.map((callout, i) => {
                    const labelY = calloutRowY(i);
                    return (
                      <g key={`${callout.kind}-${callout.familyId}`}>
                        <polyline
                          points={`${callout.target.x},${callout.target.y} ${CALLOUT_WIDTH - CALLOUT_ELBOW},${labelY} ${CALLOUT_WIDTH},${labelY}`}
                          fill="none"
                          stroke={RED}
                          strokeWidth={1.5}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                        <circle cx={callout.target.x} cy={callout.target.y} r={2.4} fill={RED} />
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div style={{ paddingTop: calloutTop, minWidth: 0 }}>
                {callouts.map((callout) => (
                  <div
                    key={`${callout.kind}-${callout.familyId}`}
                    style={{ height: CALLOUT_ROW_HEIGHT, display: 'flex', alignItems: 'center', paddingLeft: 9, fontSize: 15, fontWeight: 500 }}
                  >
                    {callout.label}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ borderTop: `1px solid ${RED_40}`, margin: '17px 0 0' }} />

            <SpecSection
              title="Physical Spec"
              rows={[
                ['Category', 'Drop Cookie'],
                ['Dimension', '3.5" \u00b1 0.2"'],
                // Tracks the build rather than sitting static — every piece you place
                // adds to it, so the sheet reads as measured, not decorative.
                ['Weight', `${DOUGH_GRAMS + placedPieces.length * GRAMS_PER_PIECE} g \u00b1 2 g`],
                ['Allergens', allergensFor(baseSelection, mixinSelections, toppingSelection).join(', ')],
              ]}
            />
            <SpecSection
              title="Handling &amp; Storage Spec"
              rows={[
                ['Shelf Life', 'Up to 4 days'],
                ['Storage', 'Airtight, room temperature'],
                ['Reheating', 'Oven at 300\u00b0F for 4 minutes'],
              ]}
            />

            <div style={{ borderTop: `1px solid ${RED_40}`, margin: '18px 0 13px' }} />

            <div style={{ display: 'flex', gap: 20 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: RED, marginBottom: 3 }}>
                  YOUR NAME
                </label>
                <input
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  maxLength={40}
                  placeholder="First name"
                  style={SPEC_INPUT_STYLE}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: RED, marginBottom: 3 }}>
                  EMAIL
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  style={SPEC_INPUT_STYLE}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginTop: 16 }}>
              <div style={{ fontSize: 11, lineHeight: 1.35, color: RED, maxWidth: 220 }}>
                We&apos;ll email you if it gets baked.
              </div>
              <button
                onClick={handleSave}
                disabled={!canSave || saveState === 'saving' || alreadySaved}
                style={{
                  padding: '10px 20px',
                  border: `2px solid ${RED}`,
                  background: RED,
                  color: CREAM,
                  fontFamily: FONT_FAMILY,
                  fontWeight: 700,
                  fontSize: 12,
                  letterSpacing: 1.4,
                  cursor: canSave && saveState !== 'saving' && !alreadySaved ? 'pointer' : 'not-allowed',
                  opacity: canSave ? 1 : 0.5,
                  whiteSpace: 'nowrap',
                }}
              >
                {saveState === 'saving' ? 'SAVING...' : alreadySaved ? 'SAVED' : 'SAVE TO GALLERY'}
              </button>
            </div>

            {saveState === 'error' && (
              <div style={{ fontSize: 12, color: RED, marginTop: 8 }}>{saveError ?? 'Something went wrong — please try again.'}</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
