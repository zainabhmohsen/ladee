import { isLocale, type Locale } from "@/domain/locale";

/**
 * Page bodies link to "/treatments#x"; readers need "/en/treatments#x".
 * Files ("/assets/…"), outside links, and in-page anchors are left alone.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/assets/") || href.startsWith("/styles/")) return href;
  const first = href.split(/[/?#]/)[1] ?? "";
  if (isLocale(first)) return href;
  if (href === "/" || /^\/[?#]/.test(href)) return `/${locale}${href.slice(1)}`;
  return `/${locale}${href}`;
}

/** "/treatments" -> "treatments", "/" -> "home". */
export function slugOfPath(path: string): string {
  const clean = path.split(/[?#]/)[0]!.replace(/^\/+|\/+$/g, "");
  return clean || "home";
}

/** The site path for a slug. */
export function pathOfSlug(slug: string): string {
  return slug === "home" ? "/" : `/${slug}`;
}

/** The same page in another language: "/en/treatments" -> "/fr/treatments". */
export function switchLocale(pathname: string, to: Locale): string {
  const parts = pathname.split("/");
  if (isLocale(parts[1])) parts[1] = to;
  else parts.splice(1, 0, to);
  const joined = parts.join("/").replace(/\/$/, "");
  return joined || `/${to}`;
}

/**
 * A "?from=" value the site accepts for its "← Back to …" links: only one of the site's
 * own pages, never an outside address.
 */
export function safeFromPath(from: string | null, known: (path: string) => boolean): string {
  if (!from) return "";
  const m = /^(\/[a-z0-9-]*)(#[a-z0-9-]+)?$/i.exec(from);
  return m && known(m[1]!) ? from : "";
}
