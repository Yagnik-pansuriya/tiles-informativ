-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Catalogue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "fileName" TEXT NOT NULL DEFAULT 'catalogue.pdf',
    "sourcePdf" TEXT,
    "sourceSize" INTEGER NOT NULL DEFAULT 0,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    "coverImage" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "qrSize" REAL NOT NULL DEFAULT 0.075,
    "showLabels" BOOLEAN NOT NULL DEFAULT true,
    "productMode" TEXT NOT NULL DEFAULT 'SELECTED',
    "extraProducts" JSONB NOT NULL DEFAULT [],
    "showQr" BOOLEAN NOT NULL DEFAULT true,
    "showOpenButton" BOOLEAN NOT NULL DEFAULT true,
    "extraPosition" TEXT NOT NULL DEFAULT 'BEFORE_LAST',
    "version" INTEGER NOT NULL DEFAULT 1,
    "downloads" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Catalogue" ("coverImage", "createdAt", "description", "downloads", "extraPosition", "extraProducts", "fileName", "id", "isActive", "order", "pageCount", "qrSize", "showLabels", "slug", "sourcePdf", "sourceSize", "title", "updatedAt", "version") SELECT "coverImage", "createdAt", "description", "downloads", "extraPosition", "extraProducts", "fileName", "id", "isActive", "order", "pageCount", "qrSize", "showLabels", "slug", "sourcePdf", "sourceSize", "title", "updatedAt", "version" FROM "Catalogue";
DROP TABLE "Catalogue";
ALTER TABLE "new_Catalogue" RENAME TO "Catalogue";
CREATE UNIQUE INDEX "Catalogue_slug_key" ON "Catalogue"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
