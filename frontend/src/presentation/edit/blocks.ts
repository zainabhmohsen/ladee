import type { Locale } from "@/domain/locale";

/**
 * Finding "the same text" in the three languages of a page.
 *
 * Each language of a page is stored as its own HTML, but the three copies have the same
 * structure (same sections, same paragraphs, same order). A block of text is found by its
 * position in that structure: the n-th child of the n-th child… from the page body. The
 * same position in another language is the same text, as long as the tag matches.
 */

const INLINE = new Set(["A", "STRONG", "EM", "B", "I", "SPAN", "SMALL", "SUP", "SUB", "BR", "CODE", "ABBR", "MARK", "U", "IMG", "TIME", "S", "Q", "CITE", "BDI", "WBR"]);
const SKIP = new Set(["STYLE", "SCRIPT", "SVG", "TEMPLATE", "INPUT", "SELECT", "TEXTAREA", "BUTTON"]);

const inlineOnly = (el: Element): boolean =>
  [...el.childNodes].every((n) => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.COMMENT_NODE || (n instanceof Element && INLINE.has(n.tagName) && inlineOnly(n)));

/** The block of text the reader clicked in (a heading, paragraph, list item…), or null. */
export function blockAt(root: Element, target: Node): Element | null {
  let el: Element | null = target instanceof Element ? target : target.parentElement;
  let found: Element | null = null;
  while (el && el !== root && root.contains(el)) {
    if (SKIP.has(el.tagName)) return null;
    if (inlineOnly(el)) found = el;
    else break;
    el = el.parentElement;
  }
  return found && (found.textContent ?? "").trim() ? found : null;
}

export function pathOf(root: Element, el: Element): number[] {
  const path: number[] = [];
  for (let x: Element | null = el; x && x !== root; x = x.parentElement) {
    const parent: Element | null = x.parentElement;
    if (!parent) return [];
    path.unshift([...parent.children].indexOf(x));
  }
  return path;
}

/** The element at the same place in another language's body; null when the structure differs there. */
export function atPath(root: Element, path: number[], tag: string): Element | null {
  let el: Element | undefined = root;
  for (const i of path) {
    el = el?.children[i];
    if (!el) return null;
  }
  return el && el !== root && el.tagName === tag ? el : null;
}

export const plain = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/**
 * A language whose text is missing or still the English one. Names and acronyms (LADEE,
 * SCN1A, EEG) are the same in every language, so they don't count: only real words do.
 */
export function needsTranslation(locale: Locale, text: string, english: string): "empty" | "english" | null {
  const t = plain(text);
  if (!t) return "empty";
  if (locale === "en") return null;
  const words = /\b[a-z][a-z’']{2,}\b/.test(t);
  if (locale === "ar") return !/[؀-ۿ]/.test(t) && words ? "english" : null;
  return words && t === plain(english) ? "english" : null;
}
