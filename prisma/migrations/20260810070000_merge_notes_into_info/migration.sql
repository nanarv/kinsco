-- The card's PICKUP block and its variable host section ("ABOUT THE HOST",
-- "GOOD TO KNOW", …) collapse into a single INFO paragraph. Existing copy is
-- preserved by joining host note first, then pickup note — the reading order the
-- card now uses.
ALTER TABLE "PopUp" ADD COLUMN "infoNote" TEXT NOT NULL DEFAULT '';

UPDATE "PopUp"
SET "infoNote" = BTRIM(COALESCE("hostNote", '') || ' ' || COALESCE("pickupNote", ''));

ALTER TABLE "PopUp" DROP COLUMN "pickupNote";
ALTER TABLE "PopUp" DROP COLUMN "hostLabel";
ALTER TABLE "PopUp" DROP COLUMN "hostNote";
