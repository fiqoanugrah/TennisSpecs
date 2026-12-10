-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('VERIFIED', 'REPORTED', 'ESTIMATED', 'UNKNOWN');

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "credit" TEXT,
    "width" INTEGER,
    "height" INTEGER,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "tour" TEXT NOT NULL,
    "hand" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "portraitId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "isDemo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Racket" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "character" TEXT[],
    "publishedAt" TIMESTAMP(3),
    "isDemo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Racket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RacketSpec" (
    "id" TEXT NOT NULL,
    "racketId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "numericValue" DECIMAL(10,3),
    "unit" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "RacketSpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerSetup" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "racketId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "observedAt" TIMESTAMP(3),

    CONSTRAINT "PlayerSetup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SetupClaim" (
    "id" TEXT NOT NULL,
    "setupId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT,
    "status" "ClaimStatus" NOT NULL,
    "note" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "SetupClaim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Source" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClaimEvidence" (
    "claimId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "observedAt" TIMESTAMP(3),

    CONSTRAINT "ClaimEvidence_pkey" PRIMARY KEY ("claimId","sourceId")
);

-- CreateTable
CREATE TABLE "HomepageRevision" (
    "id" TEXT NOT NULL,
    "headlinePrimary" TEXT NOT NULL,
    "headlineSecondary" TEXT NOT NULL,
    "eyebrow" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "heroId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "HomepageRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeaturedPlayer" (
    "homepageId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "FeaturedPlayer_pkey" PRIMARY KEY ("homepageId","playerId")
);

-- CreateTable
CREATE TABLE "FeaturedRacket" (
    "homepageId" TEXT NOT NULL,
    "racketId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "FeaturedRacket_pkey" PRIMARY KEY ("homepageId","racketId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_slug_key" ON "Player"("slug");

-- CreateIndex
CREATE INDEX "Player_publishedAt_idx" ON "Player"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Racket_slug_key" ON "Racket"("slug");

-- CreateIndex
CREATE INDEX "Racket_publishedAt_idx" ON "Racket"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RacketSpec_racketId_key_key" ON "RacketSpec"("racketId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "RacketSpec_racketId_position_key" ON "RacketSpec"("racketId", "position");

-- CreateIndex
CREATE INDEX "PlayerSetup_playerId_publishedAt_idx" ON "PlayerSetup"("playerId", "publishedAt");

-- CreateIndex
CREATE INDEX "PlayerSetup_racketId_publishedAt_idx" ON "PlayerSetup"("racketId", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerSetup_playerId_version_key" ON "PlayerSetup"("playerId", "version");

-- CreateIndex
CREATE INDEX "SetupClaim_setupId_key_idx" ON "SetupClaim"("setupId", "key");

-- CreateIndex
CREATE INDEX "SetupClaim_setupId_position_idx" ON "SetupClaim"("setupId", "position");

-- CreateIndex
CREATE INDEX "ClaimEvidence_sourceId_idx" ON "ClaimEvidence"("sourceId");

-- CreateIndex
CREATE INDEX "HomepageRevision_publishedAt_idx" ON "HomepageRevision"("publishedAt");

-- CreateIndex
CREATE INDEX "FeaturedPlayer_playerId_idx" ON "FeaturedPlayer"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "FeaturedPlayer_homepageId_position_key" ON "FeaturedPlayer"("homepageId", "position");

-- CreateIndex
CREATE INDEX "FeaturedRacket_racketId_idx" ON "FeaturedRacket"("racketId");

-- CreateIndex
CREATE UNIQUE INDEX "FeaturedRacket_homepageId_position_key" ON "FeaturedRacket"("homepageId", "position");

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Racket" ADD CONSTRAINT "Racket_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RacketSpec" ADD CONSTRAINT "RacketSpec_racketId_fkey" FOREIGN KEY ("racketId") REFERENCES "Racket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSetup" ADD CONSTRAINT "PlayerSetup_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSetup" ADD CONSTRAINT "PlayerSetup_racketId_fkey" FOREIGN KEY ("racketId") REFERENCES "Racket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetupClaim" ADD CONSTRAINT "SetupClaim_setupId_fkey" FOREIGN KEY ("setupId") REFERENCES "PlayerSetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimEvidence" ADD CONSTRAINT "ClaimEvidence_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "SetupClaim"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimEvidence" ADD CONSTRAINT "ClaimEvidence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepageRevision" ADD CONSTRAINT "HomepageRevision_heroId_fkey" FOREIGN KEY ("heroId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedPlayer" ADD CONSTRAINT "FeaturedPlayer_homepageId_fkey" FOREIGN KEY ("homepageId") REFERENCES "HomepageRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedPlayer" ADD CONSTRAINT "FeaturedPlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedRacket" ADD CONSTRAINT "FeaturedRacket_homepageId_fkey" FOREIGN KEY ("homepageId") REFERENCES "HomepageRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedRacket" ADD CONSTRAINT "FeaturedRacket_racketId_fkey" FOREIGN KEY ("racketId") REFERENCES "Racket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Keep one editorial primary per setup and retain other reports as alternatives.
CREATE UNIQUE INDEX "SetupClaim_one_primary_per_key" ON "SetupClaim" ("setupId", "key") WHERE "isPrimary";

ALTER TABLE "SetupClaim"
  ADD CONSTRAINT "SetupClaim_status_value_check"
  CHECK (("status" = 'UNKNOWN' AND "value" IS NULL) OR ("status" <> 'UNKNOWN' AND "value" IS NOT NULL AND btrim("value") <> ''));

ALTER TABLE "RacketSpec"
  ADD CONSTRAINT "RacketSpec_measurement_pair_check"
  CHECK (("numericValue" IS NULL) = ("unit" IS NULL));
