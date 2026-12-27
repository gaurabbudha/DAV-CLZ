ALTER TABLE "AdminUser"
ADD COLUMN "username" TEXT,
ADD COLUMN "avatarBytes" BYTEA,
ADD COLUMN "avatarMimeType" TEXT;

CREATE UNIQUE INDEX "AdminUser_username_key" ON "AdminUser"("username");
