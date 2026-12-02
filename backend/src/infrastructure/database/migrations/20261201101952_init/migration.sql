-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('ar', 'en', 'fr');

-- CreateEnum
CREATE TYPE "PageLayout" AS ENUM ('site', 'printable');

-- CreateEnum
CREATE TYPE "NavArea" AS ENUM ('header', 'footer');

-- CreateEnum
CREATE TYPE "NavStyle" AS ENUM ('plain', 'join', 'donate');

-- CreateTable
CREATE TABLE "pages" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "layout" "PageLayout" NOT NULL DEFAULT 'site',
    "style_profile" VARCHAR(40) NOT NULL DEFAULT 'standard',
    "main_class" VARCHAR(120) NOT NULL DEFAULT 'page',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_translations" (
    "id" UUID NOT NULL,
    "page_id" UUID NOT NULL,
    "locale" "Locale" NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "html" TEXT NOT NULL,
    "sections" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nav_links" (
    "id" UUID NOT NULL,
    "area" "NavArea" NOT NULL,
    "href" VARCHAR(300) NOT NULL,
    "style" "NavStyle" NOT NULL DEFAULT 'plain',
    "sort_order" INTEGER NOT NULL,
    "label_en" VARCHAR(120) NOT NULL,
    "label_ar" VARCHAR(120) NOT NULL,
    "label_fr" VARCHAR(120) NOT NULL,

    CONSTRAINT "nav_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ui_texts" (
    "key" VARCHAR(120) NOT NULL,
    "en" TEXT NOT NULL,
    "ar" TEXT NOT NULL,
    "fr" TEXT NOT NULL,

    CONSTRAINT "ui_texts_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "settings" (
    "key" VARCHAR(80) NOT NULL,
    "value" JSONB NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "provider_categories" (
    "key" VARCHAR(80) NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "name_en" VARCHAR(200) NOT NULL,
    "name_ar" VARCHAR(200) NOT NULL,
    "name_fr" VARCHAR(200) NOT NULL,

    CONSTRAINT "provider_categories_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "governorates" (
    "key" VARCHAR(80) NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "name_en" VARCHAR(120) NOT NULL,
    "name_ar" VARCHAR(120) NOT NULL,
    "name_fr" VARCHAR(120) NOT NULL,

    CONSTRAINT "governorates_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "providers" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(300) NOT NULL,
    "sort_name" VARCHAR(300) NOT NULL,
    "aliases" TEXT[],
    "service_texts" TEXT[],
    "locations" TEXT[],
    "search_locations" TEXT[],
    "regions" TEXT[],
    "phones" TEXT[],
    "phone_notes" TEXT[],
    "emails" TEXT[],
    "websites" TEXT[],
    "notes_en" TEXT[],
    "notes_ar" TEXT[],
    "notes_fr" TEXT[],
    "website_only" BOOLEAN NOT NULL DEFAULT false,
    "official_listing" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_category_links" (
    "provider_id" UUID NOT NULL,
    "category_key" VARCHAR(80) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "provider_category_links_pkey" PRIMARY KEY ("provider_id","category_key")
);

-- CreateTable
CREATE TABLE "provider_governorate_links" (
    "provider_id" UUID NOT NULL,
    "governorate_key" VARCHAR(80) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "provider_governorate_links_pkey" PRIMARY KEY ("provider_id","governorate_key")
);

-- CreateTable
CREATE TABLE "callback_requests" (
    "id" UUID NOT NULL,
    "contact_name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "locale" "Locale" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "handled_at" TIMESTAMP(3),

    CONSTRAINT "callback_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pages_slug_key" ON "pages"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "page_translations_page_id_locale_key" ON "page_translations"("page_id", "locale");

-- CreateIndex
CREATE INDEX "nav_links_area_sort_order_idx" ON "nav_links"("area", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "providers_code_key" ON "providers"("code");

-- CreateIndex
CREATE INDEX "provider_category_links_category_key_idx" ON "provider_category_links"("category_key");

-- CreateIndex
CREATE INDEX "callback_requests_created_at_idx" ON "callback_requests"("created_at");

-- AddForeignKey
ALTER TABLE "page_translations" ADD CONSTRAINT "page_translations_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_category_links" ADD CONSTRAINT "provider_category_links_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_category_links" ADD CONSTRAINT "provider_category_links_category_key_fkey" FOREIGN KEY ("category_key") REFERENCES "provider_categories"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_governorate_links" ADD CONSTRAINT "provider_governorate_links_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_governorate_links" ADD CONSTRAINT "provider_governorate_links_governorate_key_fkey" FOREIGN KEY ("governorate_key") REFERENCES "governorates"("key") ON DELETE CASCADE ON UPDATE CASCADE;
