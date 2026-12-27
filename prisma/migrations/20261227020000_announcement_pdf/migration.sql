CREATE TABLE "PublicAnnouncementAttachment" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicAnnouncementAttachment_pkey" PRIMARY KEY ("id")
);
