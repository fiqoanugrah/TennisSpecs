BEGIN;

CREATE TYPE "EquipmentCategory" AS ENUM ('STRING', 'SHOE', 'GRIP', 'ACCESSORY');

ALTER TABLE "HomepageRevision"
  ADD COLUMN "heroDesktopX" INTEGER NOT NULL DEFAULT 63,
  ADD COLUMN "heroDesktopY" INTEGER NOT NULL DEFAULT 48,
  ADD COLUMN "heroMobileX" INTEGER NOT NULL DEFAULT 74,
  ADD COLUMN "heroMobileY" INTEGER NOT NULL DEFAULT 44,
  ADD CONSTRAINT "HomepageRevision_crop_range_check"
    CHECK ("heroDesktopX" BETWEEN 0 AND 100 AND "heroDesktopY" BETWEEN 0 AND 100
       AND "heroMobileX" BETWEEN 0 AND 100 AND "heroMobileY" BETWEEN 0 AND 100);

ALTER TABLE "PlayerContentDraft" ADD COLUMN "setupDraft" JSONB;
ALTER TABLE "RacketContentDraft" ADD COLUMN "specDraft" JSONB;

CREATE TABLE "PublicationEvent" (
  "id" BIGSERIAL PRIMARY KEY,
  "entity" TEXT NOT NULL,
  "recordKey" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PublicationEvent_occurredAt_idx" ON "PublicationEvent" ("occurredAt");

CREATE TABLE "Brand" (
  "id" TEXT PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "isDemo" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3)
);
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand" ("slug");
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand" ("name");
CREATE INDEX "Brand_publishedAt_idx" ON "Brand" ("publishedAt");

CREATE TABLE "BrandDraft" (
  "brandId" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "isDemo" BOOLEAN NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BrandDraft_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "EquipmentItem" (
  "id" TEXT PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "category" "EquipmentCategory" NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "specifications" TEXT[],
  "brandId" TEXT,
  "imageId" TEXT,
  "isDemo" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "EquipmentItem_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "EquipmentItem_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "MediaAsset" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "EquipmentItem_slug_key" ON "EquipmentItem" ("slug");
CREATE INDEX "EquipmentItem_category_publishedAt_idx" ON "EquipmentItem" ("category", "publishedAt");
CREATE INDEX "EquipmentItem_brandId_idx" ON "EquipmentItem" ("brandId");

CREATE TABLE "EquipmentItemDraft" (
  "itemId" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "specifications" TEXT[],
  "brandId" TEXT,
  "imageId" TEXT,
  "isDemo" BOOLEAN NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EquipmentItemDraft_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "EquipmentItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "EquipmentItemDraft_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "EquipmentItemDraft_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "MediaAsset" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "Article" (
  "id" TEXT PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "coverId" TEXT,
  "relatedPlayerSlug" TEXT,
  "relatedRacketSlug" TEXT,
  "relatedEquipmentSlug" TEXT,
  "isDemo" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Article_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "MediaAsset" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Article_slug_key" ON "Article" ("slug");
CREATE INDEX "Article_publishedAt_idx" ON "Article" ("publishedAt");

CREATE TABLE "ArticleDraft" (
  "articleId" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "coverId" TEXT,
  "relatedPlayerSlug" TEXT,
  "relatedRacketSlug" TEXT,
  "relatedEquipmentSlug" TEXT,
  "isDemo" BOOLEAN NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ArticleDraft_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ArticleDraft_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "MediaAsset" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE FUNCTION tennisspecs_record_publication() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  data jsonb := to_jsonb(NEW);
  prior jsonb;
  title text;
  entity_label text;
  event_action text := 'publish';
BEGIN
  IF data->>'publishedAt' IS NULL OR (data->>'publishedAt')::timestamp > (clock_timestamp() AT TIME ZONE 'UTC') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    prior := to_jsonb(OLD);
    IF prior = data THEN RETURN NEW; END IF;
    IF prior->>'publishedAt' IS NOT NULL THEN event_action := 'update'; END IF;
  END IF;
  entity_label := CASE TG_TABLE_NAME
    WHEN 'Player' THEN 'Pemain'
    WHEN 'Racket' THEN 'Raket'
    WHEN 'Brand' THEN 'Merek'
    WHEN 'EquipmentItem' THEN 'Perlengkapan'
    WHEN 'HomepageRevision' THEN 'Beranda'
    WHEN 'PlayerSetup' THEN 'Setup pemain'
    ELSE 'Artikel'
  END;
  title := COALESCE(data->>'name', data->>'title', data->>'headlinePrimary');
  IF TG_TABLE_NAME = 'PlayerSetup' THEN
    SELECT p.name INTO title FROM "Player" p WHERE p.id = data->>'playerId';
  END IF;
  INSERT INTO "PublicationEvent" ("entity", "recordKey", "label", "action", "occurredAt")
    VALUES (entity_label, COALESCE(data->>'slug', data->>'id'), COALESCE(title, entity_label), event_action, clock_timestamp() AT TIME ZONE 'UTC');
  RETURN NEW;
END;
$$;

CREATE TRIGGER "Publication_Player" AFTER INSERT OR UPDATE ON "Player"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_Racket" AFTER INSERT OR UPDATE ON "Racket"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_Brand" AFTER INSERT OR UPDATE ON "Brand"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_EquipmentItem" AFTER INSERT OR UPDATE ON "EquipmentItem"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_Article" AFTER INSERT OR UPDATE ON "Article"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_HomepageRevision" AFTER INSERT OR UPDATE ON "HomepageRevision"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();
CREATE TRIGGER "Publication_PlayerSetup" AFTER INSERT OR UPDATE ON "PlayerSetup"
  FOR EACH ROW EXECUTE FUNCTION tennisspecs_record_publication();

COMMIT;
