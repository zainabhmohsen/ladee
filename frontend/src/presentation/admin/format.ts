import { LANGUAGE_NAMES, LOCALES, type Locale } from "@/domain/locale";

export const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const LANG_TABS = LOCALES.map((l) => ({ locale: l as Locale, label: LANGUAGE_NAMES[l] }));

/** The public address of a page in one language. */
export const siteHref = (path: string, locale: Locale) => `/${locale}${path === "/" ? "" : path}`;
