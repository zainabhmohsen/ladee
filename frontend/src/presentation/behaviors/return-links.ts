import { knownFrom, returnLabel } from "@/application/use-cases/return-links";
import { localizeHref } from "@/application/use-cases/site-links";
import type { Locale } from "@/domain/locale";

/**
 * "← Back to …" links follow where the reader came from (?from=/resources#x),
 * else they keep the page's own target. Some only make sense from one page.
 */
export function returnLinks(locale: Locale, slug: string, names: Record<string, string>) {
  const from = knownFrom(location.search, names);
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a.ladee-context-return, a.ladee-return")) {
    if (slug === "family-support" && from === "/registry") {
      link.hidden = true;
      link.style.display = "none";
      continue;
    }
    if (link.classList.contains("flow-forum-return")) link.hidden = from !== "/family-support";
    if (link.classList.contains("flow-checklist-return")) link.hidden = from !== "/transition-to-adult-care";
    const fallback = link.dataset.flowFallback ?? link.getAttribute("href") ?? "";
    link.dataset.flowFallback = fallback;
    // The stored link already carries the language; the label lookup wants the bare path.
    const target = from || fallback.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
    const label = returnLabel(locale, target, names);
    if (label) {
      link.href = localizeHref(target, locale);
      link.textContent = label;
    }
  }
}
