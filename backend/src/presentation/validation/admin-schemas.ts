import { z } from 'zod';
import { HTML_MAX, TITLE_MAX } from '../../domain/entities/page.entity';
import { LOCALES } from '../../domain/shared/locale';

const text = (max: number) => z.string().max(max);
const localized = (max: number) => z.object({ en: text(max), ar: text(max), fr: text(max) }).strict();
const lines = z.array(z.string().max(1000)).max(50).default([]);

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(1).max(200),
  })
  .strict();

export const localeParam = z.enum(LOCALES);
export const slugParam = z.string().regex(/^[a-z0-9-]{1,80}$/);
export const codeParam = z.string().regex(/^P\d{1,8}$/);
export const keyParam = z.string().min(1).max(120);

export const pageTranslationSchema = z.object({ title: text(TITLE_MAX), html: text(HTML_MAX) }).strict();
export const publishedSchema = z.object({ published: z.boolean() }).strict();
export const navLinkSchema = z.object({ label: localized(120), href: text(300) }).strict();
export const uiTextSchema = localized(2000);
/** A page draft: only the edited languages. Checked fully when it is published. */
export const pageDraftSchema = z
  .object({ ar: pageTranslationSchema.optional(), en: pageTranslationSchema.optional(), fr: pageTranslationSchema.optional() })
  .strict()
  .refine((v) => v.ar || v.en || v.fr, 'Nothing to save');
export const navDraftSchema = z.object({ label: localized(120) }).strict();
export const callbacksOpenSchema = z.object({ open: z.boolean() }).strict();
export const handledSchema = z.object({ handled: z.boolean() }).strict();
export const categoryNameSchema = z.object({ name: localized(200) }).strict();

export const providerSchema = z
  .object({
    name: text(300),
    sortName: text(300).default(''),
    aliases: lines,
    categories: z.array(z.string().max(80)).min(1).max(20),
    governorates: z.array(z.string().max(80)).max(20).default([]),
    serviceTexts: lines,
    serviceTextsAr: z.array(z.string().max(1000)).max(50).optional(),
    serviceTextsFr: z.array(z.string().max(1000)).max(50).optional(),
    locations: lines,
    searchLocations: lines,
    regions: lines,
    phones: lines,
    phoneNotes: lines,
    emails: lines,
    websites: lines,
    notes: z.object({ en: lines, ar: lines, fr: lines }).strict(),
    websiteOnly: z.boolean().default(false),
    officialListing: z.boolean().default(false),
    published: z.boolean().default(true),
  })
  .strict();

export type LoginBody = z.infer<typeof loginSchema>;
export type ProviderBody = z.infer<typeof providerSchema>;
