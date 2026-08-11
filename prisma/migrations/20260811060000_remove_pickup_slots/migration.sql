-- Pickup windows are no longer part of the product. Orders referenced a slot via a
-- required FK, so that column goes first, then the table it pointed at.
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_pickupSlotId_fkey";
ALTER TABLE "Order" DROP COLUMN "pickupSlotId";
DROP TABLE "PickupSlot";
