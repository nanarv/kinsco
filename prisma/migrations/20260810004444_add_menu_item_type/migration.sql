/*
  Warnings:

  - Added the required column `type` to the `MenuItem` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "MenuItemType" AS ENUM ('Bun', 'Cookie');

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "type" "MenuItemType" NOT NULL;
