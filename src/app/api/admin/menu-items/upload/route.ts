import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { MENU_IMAGE_PREFIX } from '@/lib/menuImages';
import { AUDIT_ACTIONS, adminActor, recordAudit } from '@/lib/audit';
import { ImageUploadError, prepareImageUpload } from '@/lib/imageUpload';

// Mirrors /api/admin/upload but writes under the menu-items prefix — see
// src/lib/menuImages.ts for why these two must not share a prefix.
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

  const blob = await put(`${MENU_IMAGE_PREFIX}${image.filename}`, image.buffer, {
    access: 'public',
    addRandomSuffix: true,
    contentType: image.contentType,
  });

  await recordAudit({
    action: AUDIT_ACTIONS.imageUpload,
    actor: adminActor(req),
    targetType: 'Blob',
    targetId: blob.url,
    summary: `Uploaded menu item image ${image.filename}`,
    details: { url: blob.url, contentType: image.contentType, bytes: image.buffer.byteLength },
  });

  return NextResponse.json({ url: blob.url });
}
