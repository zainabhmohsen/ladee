-- CreateTable
CREATE TABLE "group_requests" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "contact" VARCHAR(160) NOT NULL,
    "group_key" VARCHAR(40) NOT NULL,
    "locale" "Locale" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "group_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "group_requests_created_at_idx" ON "group_requests"("created_at");

-- Texts for the parent-group form (added only where missing, so dashboard edits are kept).
INSERT INTO "ui_texts" ("key", "en", "ar", "fr") VALUES
  ('groups.chooseOne', 'Which group interests you? Choose one.', 'أيّ مجموعة تهمّكم؟ اختاروا واحدة.', 'Quel groupe vous intéresse ? Choisissez-en un.'),
  ('groups.send', 'Request an invitation', 'اطلبوا دعوة', 'Demandez une invitation'),
  ('groups.sent', 'Thank you. The group coordinator will contact you.', 'شكرًا لكم. سيتواصل معكم منسّق المجموعة.', 'Merci. Le coordinateur du groupe vous contactera.'),
  ('groups.failed', 'We could not send your request. Please try again.', 'تعذّر إرسال طلبكم. حاولوا مرة أخرى.', 'Votre demande n’a pas pu être envoyée. Réessayez.'),
  ('groups.check', 'Please add your name, a phone number or email, choose a group and agree to be contacted.', 'يرجى إدخال اسمكم ورقم هاتف أو بريد إلكتروني، واختيار مجموعة، والموافقة على التواصل معكم.', 'Indiquez votre nom, un téléphone ou un e-mail, choisissez un groupe et acceptez d’être contacté.')
ON CONFLICT ("key") DO NOTHING;
