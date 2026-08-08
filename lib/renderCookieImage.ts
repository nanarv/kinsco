import { findBase, findMixinFamily, findTopping, resolveArt, type Selection } from '@/lib/cookie-catalog';
import { RED } from '@/lib/theme';

export interface PlacedPieceArt {
  kind: 'mixin' | 'topping';
  familyId: string;
  variantId: string;
  dx: number;
  dy: number;
  size: number;
}

const PREVIEW_SIZE = 380;
// Kept modest (not 2x+) since the PNG is stored inline in localStorage, which has a
// small (~5-10MB) per-origin quota — oversized images can exhaust it.
const PIXEL_RATIO = 1.5;
const PIECE_BASE_FILTER = 'drop-shadow(0 3px 3px rgba(0,0,0,0.28)) saturate(1.15) contrast(1.06)';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draws `img` into the box (x, y, w, h) the way CSS `background-size: contain;
 * background-position: center` would — scaled to fit, centered, no cropping. */
function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** Renders the cookie preview (base + placed pieces) to a PNG data URL, replicating
 * the layered <div> composition in CookieBuilder's preview exactly, without needing
 * to snapshot live DOM. */
export async function renderCookiePng(base: Selection, pieces: PlacedPieceArt[]): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = PREVIEW_SIZE * PIXEL_RATIO;
  canvas.height = PREVIEW_SIZE * PIXEL_RATIO;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO);

  const baseFamily = findBase(base.familyId);
  if (baseFamily) {
    const { src, filter } = resolveArt(baseFamily, base.variantId);
    const img = await loadImage(src);
    ctx.save();
    ctx.filter = filter;
    drawContain(ctx, img, 0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(PREVIEW_SIZE / 2, PREVIEW_SIZE / 2, PREVIEW_SIZE / 2 + 14 - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const piece of pieces) {
    const family = piece.kind === 'mixin' ? findMixinFamily(piece.familyId) : findTopping(piece.familyId);
    if (!family) continue;
    const { src, filter } = resolveArt(family, piece.variantId);
    const img = await loadImage(src);
    const pieceFilter = filter !== 'none' ? `${PIECE_BASE_FILTER} ${filter}` : PIECE_BASE_FILTER;
    ctx.save();
    ctx.filter = pieceFilter;
    const cx = PREVIEW_SIZE / 2 + piece.dx;
    const cy = PREVIEW_SIZE / 2 + piece.dy;
    drawContain(ctx, img, cx - piece.size / 2, cy - piece.size / 2, piece.size, piece.size);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}
