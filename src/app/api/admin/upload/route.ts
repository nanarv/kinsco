import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { PREORDER_IMAGE_PREFIX } from '@/lib/preorderImages';
import { ImageUploadError, prepareImageUpload } from '@/lib/imageUpload';

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  // A body too large for the platform to parse never reaches our size check, and the
  // resulting empty form would otherwise surface as a confusing "No file provided".
  if (!form) {
    return NextResponse.json({ error: 'Upload failed — the file may be too large.' }, { status: 413 });
  }

  let image;
  try {
    image = await prepareImageUpload(form.get('file'));
  } catch (err) {
    if (err instanceof ImageUploadError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }

  const blob = await put(`${PREORDER_IMAGE_PREFIX}${image.filename}`, image.buffer, {
    access: 'public',
    addRandomSuffix: true,
    contentType: image.contentType,
  });

  return NextResponse.json({ url: blob.url });
}
