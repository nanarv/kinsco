-- CreateTable
CREATE TABLE "PopUpOrderableItem" (
    "id" TEXT NOT NULL,
    "popUpId" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PopUpOrderableItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PopUpOrderableItem_popUpId_menuItemId_key" ON "PopUpOrderableItem"("popUpId", "menuItemId");

-- AddForeignKey
ALTER TABLE "PopUpOrderableItem" ADD CONSTRAINT "PopUpOrderableItem_popUpId_fkey" FOREIGN KEY ("popUpId") REFERENCES "PopUp"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PopUpOrderableItem" ADD CONSTRAINT "PopUpOrderableItem_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
