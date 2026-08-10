import sharp from 'sharp';

// Staff upload straight from a phone, where a single photo is routinely 5–15 MB at
// 4000px — displayed on the site at ~80px. Compressing here, before anything reaches
// blob storage, means an oversized original can never enter the system no matter who
// uploads it. Serving-side optimization alone wouldn't give that guarantee: the
// original would still be sitting in storage, full size, one direct link away.
const MAX_DIMENSION = 1200;
const WEBP_QUALITY = 82;

// Generous, since we shrink it immediately — this only exists to reject absurd input.
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export interface PreparedImage {
  buffer: Buffer;
  filename: string;
  contentType: string;
}

export class ImageUploadError extends Error {}

/**
 * Validates an uploaded file and re-encodes it as a bounded WebP.
 *
 * SVGs pass through untouched — they're vector logos, and rasterizing them would make
 * them both larger and worse.
 */
export async function prepareImageUpload(file: unknown): Promise<PreparedImage> {
  if (!file || !(file instanceof File)) {
    throw new ImageUploadError('No file provided');
  }
  if (!file.type.startsWith('image/')) {
    throw new ImageUploadError('File must be an image');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ImageUploadError('Image must be under 25MB');
  }

  const input = Buffer.from(await file.arrayBuffer());
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';

  if (file.type === 'image/svg+xml') {
    return { buffer: input, filename: `${baseName}.svg`, contentType: file.type };
  }

  let buffer: Buffer;
  try {
    buffer = await sharp(input)
      .rotate() // honour EXIF orientation before stripping metadata
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
  } catch {
    throw new ImageUploadError('That image could not be read — try a JPEG, PNG, or WebP');
  }

  return { buffer, filename: `${baseName}.webp`, contentType: 'image/webp' };
}
