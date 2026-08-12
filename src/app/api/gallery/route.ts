import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import sharp from 'sharp';
import { prisma } from '@/lib/prisma';
import { describeCookie } from '@/lib/cookie-catalog';
import { GALLERY_IMAGE_PREFIX, MAX_COOKIE_NAME, MAX_CREATOR_NAME, formatSku, parseRecipe } from '@/lib/gallery';

// The builder renders its preview to a PNG data URL client-side (canvas), so the image
// arrives as base64 rather than multipart — hence the local decode instead of
// lib/imageUpload's File-based path. Cap is generous against a ~760px transparent PNG
// (~0.5MB encoded) but small enough that nobody uses this endpoint as free storage.
const MAX_DATA_URL_CHARS = 6 * 1024 * 1024;
const DATA_URL_RE = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/;

// Rendered at 2x the 380px preview; re-encoded here so what lands in blob storage is
// always a bounded WebP regardless of what was posted.
const GALLERY_IMAGE_SIZE = 760;
const WEBP_QUALITY = 88;

const EMAIL_RE = /.+@.+\..+/; // same loose shape as the orders route

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const fields = body as Record<string, unknown>;
  const cookieName = typeof fields.cookieName === 'string' ? fields.cookieName.trim() : '';
  const creatorName = typeof fields.creatorName === 'string' ? fields.creatorName.trim() : '';
  const email = typeof fields.email === 'string' ? fields.email.trim() : '';

  if (!cookieName || cookieName.length > MAX_COOKIE_NAME) {
    return NextResponse.json({ error: 'Give your cookie a name' }, { status: 400 });
  }
  if (!creatorName || creatorName.length > MAX_CREATOR_NAME) {
    return NextResponse.json({ error: 'Add your name' }, { status: 400 });
  }
  // Optional — the builder asks for it but has never required it.
  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'That email doesn’t look right' }, { status: 400 });
  }

  const recipe = parseRecipe(fields);
  if (!recipe) {
    return NextResponse.json({ error: 'That cookie recipe isn’t valid' }, { status: 400 });
  }

  const imageDataUrl = typeof fields.imageDataUrl === 'string' ? fields.imageDataUrl : '';
  if (!imageDataUrl || imageDataUrl.length > MAX_DATA_URL_CHARS) {
    return NextResponse.json({ error: 'That cookie image is missing or too large' }, { status: 400 });
  }
  const match = DATA_URL_RE.exec(imageDataUrl);
  if (!match) {
    return NextResponse.json({ error: 'That cookie image could not be read' }, { status: 400 });
  }

  let webp: Buffer;
  try {
    webp = await sharp(Buffer.from(match[1], 'base64'))
      .resize({ width: GALLERY_IMAGE_SIZE, height: GALLERY_IMAGE_SIZE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY }) // keeps the alpha channel, so cards sit on the page background
      .toBuffer();
  } catch {
    return NextResponse.json({ error: 'That cookie image could not be read' }, { status: 400 });
  }

  const blob = await put(`${GALLERY_IMAGE_PREFIX}cookie.webp`, webp, {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'image/webp',
  });

  const cookie = await prisma.galleryCookie.create({
    data: {
      cookieName,
      creatorName,
      email,
      baseFamilyId: recipe.base.familyId,
      baseVariantId: recipe.base.variantId,
      mixins: recipe.mixins,
      topping: recipe.topping ?? undefined,
      description: describeCookie(recipe.base, recipe.mixins, recipe.topping),
      imageUrl: blob.url,
    },
    select: { id: true, skuNumber: true },
  });

  // The SKU is assigned by the database, so the sheet's corner can only fill in once
  // the save lands — the builder shows it there in place of "PENDING".
  return NextResponse.json({ id: cookie.id, sku: formatSku(cookie.skuNumber) }, { status: 201 });
}
