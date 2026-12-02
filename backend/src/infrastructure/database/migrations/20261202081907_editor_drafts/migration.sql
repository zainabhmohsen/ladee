-- CreateTable
CREATE TABLE "drafts" (
    "key" VARCHAR(200) NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drafts_pkey" PRIMARY KEY ("key")
);
