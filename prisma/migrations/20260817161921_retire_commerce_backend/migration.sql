/*
  Warnings:

  - You are about to drop the `Customer` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MenuItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Order` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `OrderItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PopUp` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PopUpFeaturedItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PopUpFeaturedSet` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PopUpOrderableItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Set` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SetItem` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_customerId_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_popUpId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_menuItemId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpFeaturedItem" DROP CONSTRAINT "PopUpFeaturedItem_menuItemId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpFeaturedItem" DROP CONSTRAINT "PopUpFeaturedItem_popUpId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpFeaturedSet" DROP CONSTRAINT "PopUpFeaturedSet_popUpId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpFeaturedSet" DROP CONSTRAINT "PopUpFeaturedSet_setId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpOrderableItem" DROP CONSTRAINT "PopUpOrderableItem_menuItemId_fkey";

-- DropForeignKey
ALTER TABLE "PopUpOrderableItem" DROP CONSTRAINT "PopUpOrderableItem_popUpId_fkey";

-- DropForeignKey
ALTER TABLE "SetItem" DROP CONSTRAINT "SetItem_menuItemId_fkey";

-- DropForeignKey
ALTER TABLE "SetItem" DROP CONSTRAINT "SetItem_setId_fkey";

-- DropTable
DROP TABLE "Customer";

-- DropTable
DROP TABLE "MenuItem";

-- DropTable
DROP TABLE "Order";

-- DropTable
DROP TABLE "OrderItem";

-- DropTable
DROP TABLE "PopUp";

-- DropTable
DROP TABLE "PopUpFeaturedItem";

-- DropTable
DROP TABLE "PopUpFeaturedSet";

-- DropTable
DROP TABLE "PopUpOrderableItem";

-- DropTable
DROP TABLE "Set";

-- DropTable
DROP TABLE "SetItem";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "PopUpStatus";
