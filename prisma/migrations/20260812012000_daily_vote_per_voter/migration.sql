-- The upvote limit moved from one-per-cookie-per-day to one-per-browser-per-day, so
-- enforcement moves off the per-cookie rows onto a row each voter has exactly one of.

-- DropIndex
DROP INDEX "GalleryCookieVote_cookieId_ipHash_idx";

-- AlterTable
ALTER TABLE "GalleryCookieVote" DROP COLUMN "ipHash";

-- CreateTable
CREATE TABLE "GalleryVoter" (
    "id" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "lastVotedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryVoter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GalleryVoter_ipHash_lastVotedAt_idx" ON "GalleryVoter"("ipHash", "lastVotedAt");

-- AddForeignKey
ALTER TABLE "GalleryCookieVote" ADD CONSTRAINT "GalleryCookieVote_voterId_fkey" FOREIGN KEY ("voterId") REFERENCES "GalleryVoter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
