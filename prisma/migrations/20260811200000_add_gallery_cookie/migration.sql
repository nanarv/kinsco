-- CreateTable
CREATE TABLE "GalleryCookie" (
    "id" TEXT NOT NULL,
    "cookieName" TEXT NOT NULL,
    "creatorName" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "baseFamilyId" TEXT NOT NULL,
    "baseVariantId" TEXT NOT NULL,
    "mixins" JSONB NOT NULL,
    "topping" JSONB,
    "description" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryCookie_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GalleryCookie_createdAt_idx" ON "GalleryCookie"("createdAt");
