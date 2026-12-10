BEGIN;

-- CreateTable
CREATE TABLE "PlayerContentDraft" (
    "playerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "tour" TEXT NOT NULL,
    "hand" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "portraitId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerContentDraft_pkey" PRIMARY KEY ("playerId")
);

-- CreateTable
CREATE TABLE "RacketContentDraft" (
    "racketId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "character" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RacketContentDraft_pkey" PRIMARY KEY ("racketId")
);

-- CreateTable
CREATE TABLE "AdminSession" (
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateIndex
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");

-- CreateIndex
CREATE INDEX "MediaAsset_path_idx" ON "MediaAsset"("path");

-- AddForeignKey
ALTER TABLE "PlayerContentDraft" ADD CONSTRAINT "PlayerContentDraft_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerContentDraft" ADD CONSTRAINT "PlayerContentDraft_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RacketContentDraft" ADD CONSTRAINT "RacketContentDraft_racketId_fkey" FOREIGN KEY ("racketId") REFERENCES "Racket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RacketContentDraft" ADD CONSTRAINT "RacketContentDraft_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
