import { LOCALE_CHOSEN_COOKIE, LOCALE_COOKIE, type Locale } from "@/domain/locale";

const YEAR = 60 * 60 * 24 * 365;

/** Remembers the language the reader picked (the gate is then not shown again). */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax`;
  document.cookie = `${LOCALE_CHOSEN_COOKIE}=1; path=/; max-age=${YEAR}; samesite=lax`;
}

export function hasCookie(name: string): boolean {
  return document.cookie.split("; ").some((c) => c.startsWith(`${name}=`));
}

/**
 * A plain hint (not the session) that this browser has an editor signed in, so the public
 * site can show an "Edit this page" button without asking the API. The API still checks the
 * real, httpOnly session cookie for every change.
 */
export const EDITOR_HINT_COOKIE = "ladee_editor";

export function setEditorHint() {
  document.cookie = `${EDITOR_HINT_COOKIE}=1; path=/; max-age=${60 * 60 * 12}; samesite=lax`;
}

export function clearEditorHint() {
  document.cookie = `${EDITOR_HINT_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
