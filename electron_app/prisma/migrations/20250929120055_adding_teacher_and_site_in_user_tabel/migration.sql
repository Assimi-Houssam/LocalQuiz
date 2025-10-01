/*
  Warnings:

  - You are about to drop the column `userId` on the `user` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_user" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "token" TEXT,
    "site" TEXT,
    "teacher" TEXT,
    "url" TEXT
);
INSERT INTO "new_user" ("id", "token", "url") SELECT "id", "token", "url" FROM "user";
DROP TABLE "user";
ALTER TABLE "new_user" RENAME TO "user";
CREATE UNIQUE INDEX "user_token_key" ON "user"("token");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
