BEGIN;

CREATE TYPE "StrokeAngle" AS ENUM ('SIDE', 'REAR');
CREATE TYPE "StrokeHand" AS ENUM ('RIGHT', 'LEFT');

CREATE TABLE "StrokeClip" (
  "id" TEXT PRIMARY KEY,
  "playerId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "angle" "StrokeAngle" NOT NULL,
  "hand" "StrokeHand" NOT NULL,
  "sourceUrl" TEXT,
  "credit" TEXT NOT NULL,
  "rightsNote" TEXT NOT NULL,
  "observedAt" TIMESTAMP(3),
  "videoKey" TEXT NOT NULL,
  "previewKey" TEXT,
  "signature" JSONB NOT NULL,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StrokeClip_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "StrokeClip_videoKey_key" ON "StrokeClip" ("videoKey");
CREATE UNIQUE INDEX "StrokeClip_previewKey_key" ON "StrokeClip" ("previewKey");
CREATE INDEX "StrokeClip_playerId_publishedAt_idx" ON "StrokeClip" ("playerId", "publishedAt");
CREATE INDEX "StrokeClip_publishedAt_idx" ON "StrokeClip" ("publishedAt");

COMMIT;
