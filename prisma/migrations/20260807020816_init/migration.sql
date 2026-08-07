-- CreateTable
CREATE TABLE "CookieSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cookieName" TEXT NOT NULL,
    "creatorName" TEXT NOT NULL,
    "baseId" TEXT NOT NULL,
    "mixinIds" JSONB NOT NULL,
    "toppingId" TEXT NOT NULL,
    "imageBase64" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "CookieSubmission_createdAt_idx" ON "CookieSubmission"("createdAt");
