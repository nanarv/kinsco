import { list, del } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { MENU_IMAGE_PREFIX } from '@/lib/menuImages';

export const PREORDER_IMAGE_PREFIX = 'preorder-images/';

// Every prefix this app uploads to. Scoped deliberately rather than listing the whole
// store, so a blob uploaded by anything else is never a deletion candidate.
const MANAGED_PREFIXES = [PREORDER_IMAGE_PREFIX, MENU_IMAGE_PREFIX];

// An image can be uploaded well before the record referencing it is saved — the menu
// editor uploads immediately but only persists imagePath on "Save changes". Anything
// newer than this is left alone so an unrelated save can't delete an in-flight upload.
const MIN_AGE_MS = 60 * 60 * 1000;

/**
 * Deletes uploaded images that nothing on the site references any more.
 *
 * Uploads live in blob storage independently of the records pointing at them, so
 * removing an <img> from a pre-order description, clearing a menu item's photo, or
 * replacing either one leaves the old blob behind. This collects every URL the site
 * actually renders — pre-order intro HTML *and* menu item photos — and removes the
 * rest. Both sources matter: checking only one would delete the other's images.
 */
export async function pruneUnusedImages(): Promise<void> {
  const [blobLists, popUps, menuItems] = await Promise.all([
    Promise.all(MANAGED_PREFIXES.map((prefix) => list({ prefix }))),
    prisma.popUp.findMany({ select: { preorderIntro: true } }),
    prisma.menuItem.findMany({ select: { imagePath: true } }),
  ]);

  const blobs = blobLists.flatMap((result) => result.blobs);
  if (blobs.length === 0) return;

  const usedUrls = new Set<string>();

  const srcPattern = /<img[^>]+src="([^"]+)"/g;
  for (const { preorderIntro } of popUps) {
    for (const match of preorderIntro.matchAll(srcPattern)) {
      usedUrls.add(match[1]);
    }
  }

  for (const { imagePath } of menuItems) {
    if (imagePath) usedUrls.add(imagePath);
  }

  const cutoff = Date.now() - MIN_AGE_MS;
  const orphaned = blobs.filter((blob) => !usedUrls.has(blob.url) && new Date(blob.uploadedAt).getTime() < cutoff);

  await Promise.all(orphaned.map((blob) => del(blob.url)));
}
