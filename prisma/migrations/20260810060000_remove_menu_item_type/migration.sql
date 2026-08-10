-- The Bun/Cookie distinction was never read anywhere — no display, filtering, or
-- grouping used it — so the column and its enum come out.
ALTER TABLE "MenuItem" DROP COLUMN "type";
DROP TYPE "MenuItemType";
