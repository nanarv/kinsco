-- AlterTable
-- SERIAL backfills the existing rows in physical order before the sequence takes over,
-- so cookies saved before this migration keep a stable number too.
ALTER TABLE "GalleryCookie" ADD COLUMN     "voteCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "skuNumber" SERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "GalleryCookie_skuNumber_key" ON "GalleryCookie"("skuNumber");

-- CreateTable
CREATE TABLE "GalleryCookieVote" (
    "id" TEXT NOT NULL,
    "cookieId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "voteCount" INTEGER NOT NULL DEFAULT 1,
    "lastVotedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryCookieVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GalleryCookieVote_cookieId_ipHash_idx" ON "GalleryCookieVote"("cookieId", "ipHash");

-- CreateIndex
CREATE INDEX "GalleryCookieVote_voterId_lastVotedAt_idx" ON "GalleryCookieVote"("voterId", "lastVotedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GalleryCookieVote_cookieId_voterId_key" ON "GalleryCookieVote"("cookieId", "voterId");

-- AddForeignKey
ALTER TABLE "GalleryCookieVote" ADD CONSTRAINT "GalleryCookieVote_cookieId_fkey" FOREIGN KEY ("cookieId") REFERENCES "GalleryCookie"("id") ON DELETE CASCADE ON UPDATE CASCADE;
