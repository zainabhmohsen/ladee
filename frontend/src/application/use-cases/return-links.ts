import type { Locale } from "@/domain/locale";

/**
 * "← Back to Resources" in the reader's language, for a link back to `path`
 * (a site path like "/resources#diagnosis"). `names` holds each known page's short name.
 */
export function returnLabel(locale: Locale, path: string, names: Record<string, string>): string {
  const page = path.split("#")[0] || "/";
  const name = names[page];
  if (!name) return "";
  if (locale === "ar") return `العودة إلى ${name} ←`;
  if (locale === "fr") return `${page === "/" ? "← Retour à " : "← Retour vers "}${name}`;
  return `← Back to ${name}`;
}

/** The "?from=" page, if it is one the site has a name for; anything else is ignored. */
export function knownFrom(search: string, names: Record<string, string>): string {
  const from = new URLSearchParams(search).get("from") ?? "";
  const m = /^(\/[a-z0-9-]*)(#[a-z0-9-]+)?$/i.exec(from);
  return m && Object.hasOwn(names, m[1]!) ? from : "";
}

/** The return-link names from the site texts ("return:/resources" -> "Resources"). */
export function returnNames(text: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(text)
      .filter(([k]) => k.startsWith("return:"))
      .map(([k, v]) => [k.slice("return:".length), v]),
  );
}
