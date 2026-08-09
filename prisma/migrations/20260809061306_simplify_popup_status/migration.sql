-- AlterEnum
BEGIN;
CREATE TYPE "PopUpStatus_new" AS ENUM ('draft', 'open', 'walkup', 'past');
ALTER TABLE "PopUp" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "PopUp" ALTER COLUMN "status" TYPE "PopUpStatus_new" USING ("status"::text::"PopUpStatus_new");
ALTER TYPE "PopUpStatus" RENAME TO "PopUpStatus_old";
ALTER TYPE "PopUpStatus_new" RENAME TO "PopUpStatus";
DROP TYPE "PopUpStatus_old";
ALTER TABLE "PopUp" ALTER COLUMN "status" SET DEFAULT 'draft';
COMMIT;
