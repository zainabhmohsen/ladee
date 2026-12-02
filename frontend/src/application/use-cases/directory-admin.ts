import type { AdminProvider, DirectoryLists } from "@/domain/entities/admin";
import type { Directory } from "@/domain/entities/directory";
import type { Locale } from "@/domain/locale";

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/**
 * The care directory as the website shows it, built from the dashboard's data, for edit mode:
 * same lists, same order, services and notes in the page's language. Hidden providers are included so the
 * editor can find and change them (they carry a "hidden" badge).
 */
export function directoryForEditing(lists: DirectoryLists, providers: AdminProvider[], locale: Locale, mode: string): Directory {
  const name = (n: { en: string; ar: string; fr: string }) => n[locale] || n.en;
  const rows = providers
    .filter((p) => mode === "all" || p.categories.includes(mode))
    .sort(
      (a, b) =>
        collator.compare(a.sortName || a.name, b.sortName || b.name) ||
        collator.compare(a.name, b.name) ||
        collator.compare(a.locations.join(" "), b.locations.join(" ")) ||
        collator.compare(a.code, b.code),
    );
  return {
    categories: lists.categories.filter((c) => mode === "all" || c.key === mode).map((c) => ({ key: c.key, name: name(c.name) })),
    governorates: lists.governorates.map((g) => ({ key: g.key, name: name(g.name) })),
    providers: rows.map(({ serviceTextsAr, serviceTextsFr, ...p }) => {
      const own = locale === "ar" ? serviceTextsAr : locale === "fr" ? serviceTextsFr : p.serviceTexts;
      return { ...p, serviceTexts: own?.length ? own : p.serviceTexts, notes: p.notes[locale] };
    }),
  };
}
