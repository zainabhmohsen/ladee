import { z } from 'zod';
import { CONDITION_MAX, CONTACT_NAME_MAX } from '../../domain/entities/callback-request.entity';
import { DEFAULT_LOCALE, LOCALES } from '../../domain/shared/locale';

const locale = z.enum(LOCALES).default(DEFAULT_LOCALE);

export const localeQuery = z.object({ locale }).strip();

export const directoryQuery = z
  .object({
    locale,
    mode: z.string().regex(/^[a-z0-9-]{1,80}$/).default('all'),
  })
  .strip();

export const searchQuery = z
  .object({
    locale,
    q: z.string().max(100).default(''),
  })
  .strip();

export const callbackSchema = z
  .object({
    patientName: z.string().trim().min(2).max(CONTACT_NAME_MAX),
    condition: z.string().trim().min(2).max(CONDITION_MAX),
    contactName: z.string().trim().max(CONTACT_NAME_MAX).optional(),
    phone: z.string().trim().min(7).max(40),
    permission: z.literal(true),
    locale: z.enum(LOCALES),
  })
  .strict();

export type LocaleQuery = z.infer<typeof localeQuery>;
export type DirectoryQuery = z.infer<typeof directoryQuery>;
export type SearchQuery = z.infer<typeof searchQuery>;
export type CallbackBody = z.infer<typeof callbackSchema>;
