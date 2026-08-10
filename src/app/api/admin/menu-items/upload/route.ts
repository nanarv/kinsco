import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { MENU_IMAGE_PREFIX } from '@/lib/menuImages';

const MAX_SIZE_BYTES = 8 * 1024 * 1024;

// Mirrors /api/admin/upload but writes under the menu-items prefix — see
// src/lib/menuImages.ts for why these two must not share a prefix.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'File must be an image' }, { status: 400 });
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'Image must be under 8MB' }, { status: 400 });
  }

  const blob = await put(`${MENU_IMAGE_PREFIX}${file.name}`, file, {
    access: 'public',
    addRandomSuffix: true,
  });

  return NextResponse.json({ url: blob.url });
}
