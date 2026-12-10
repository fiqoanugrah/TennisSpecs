BEGIN;

CREATE TYPE "StrokeKind" AS ENUM ('FOREHAND', 'BACKHAND');

ALTER TABLE "StrokeClip"
  ADD COLUMN "kind" "StrokeKind" NOT NULL DEFAULT 'FOREHAND',
  ALTER COLUMN "signature" DROP NOT NULL,
  ADD CONSTRAINT "StrokeClip_forehand_signature_check"
    CHECK ("kind" = 'BACKHAND' OR "signature" IS NOT NULL);

COMMIT;
