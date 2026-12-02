export const LOCALES = ["ar", "en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";
/** Remembers the reader's language between visits. */
export const LOCALE_COOKIE = "ladee_lang";
/** Set once the reader has picked a language, so the language gate is not shown again. */
export const LOCALE_CHOSEN_COOKIE = "ladee_lang_chosen";

export const LANGUAGE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English", fr: "Français" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function direction(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
