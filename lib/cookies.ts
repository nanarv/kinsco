import type { CookieSubmission } from '@/lib/generated/prisma/client';
import type { CookieSubmissionDTO } from '@/lib/types';

export function serializeCookie(row: CookieSubmission): CookieSubmissionDTO {
  return {
    id: row.id,
    cookieName: row.cookieName,
    creatorName: row.creatorName,
    baseId: row.baseId,
    mixinIds: Array.isArray(row.mixinIds) ? (row.mixinIds as string[]) : [],
    toppingId: row.toppingId,
    imageBase64: row.imageBase64,
    createdAt: row.createdAt.toISOString(),
  };
}
