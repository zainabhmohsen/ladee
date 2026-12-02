/** The site's languages. Arabic is the default, as on the original site. */
export const LOCALES = ['ar', 'en', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ar';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** A text in each of the three languages. */
export type LocalizedText = Record<Locale, string>;

/** Index of a language in the old [English, Arabic, French] triples. */
export function tripleIndex(locale: Locale): 0 | 1 | 2 {
  return locale === 'ar' ? 1 : locale === 'fr' ? 2 : 0;
}
