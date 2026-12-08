-- Clearer messages for the parent-group form (added only where missing, so dashboard edits are kept).
INSERT INTO "ui_texts" ("key", "en", "ar", "fr") VALUES
  ('groups.needName', 'Please write your name.', 'يرجى كتابة اسمكم.', 'Indiquez votre nom.'),
  ('groups.needContact', 'Please write a phone number (at least 7 digits) or an email address.', 'يرجى كتابة رقم هاتف (7 أرقام على الأقل) أو بريد إلكتروني.', 'Indiquez un numéro de téléphone (au moins 7 chiffres) ou une adresse e-mail.'),
  ('groups.needGroup', 'Please choose a group.', 'يرجى اختيار مجموعة.', 'Choisissez un groupe.'),
  ('groups.needAgree', 'Please tick “I agree to be contacted” at the end of the form.', 'يرجى وضع علامة على «أوافق على التواصل معي» في آخر النموذج.', 'Cochez « J’accepte d’être contacté » à la fin du formulaire.')
ON CONFLICT ("key") DO NOTHING;
