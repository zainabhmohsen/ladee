import type { Provider } from "@/domain/entities/directory";

export const PAGE_SIZE = 24;

/** Lower case, no accents, Arabic alef and ya forms folded together. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    // Latin accents and Arabic marks (hamza below/above, short vowels) split off by NFKD.
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي");
}

export interface DirectoryQuery {
  text: string;
  governorate: string;
  /** Show only this provider (from a search result link). */
  exactProvider?: string;
}

/** Same matching as the original directory: name, aliases, services, notes, places, phones, emails. */
export function filterProviders(rows: Provider[], q: DirectoryQuery): Provider[] {
  const text = normalizeText(q.text).trim();
  const digits = text.replace(/\D/g, "");
  return rows.filter((r) => {
    if (q.exactProvider && r.code !== q.exactProvider) return false;
    if (q.governorate && !r.governorates.includes(q.governorate)) return false;
    if (!text) return true;
    const haystack = normalizeText([r.name, ...r.aliases, ...r.serviceTexts, ...r.notes, ...r.searchLocations, ...r.regions, ...r.phones, ...r.emails].join(" "));
    return haystack.includes(text) || (digits.length >= 4 && r.phones.some((p) => p.replace(/\D/g, "").includes(digits)));
  });
}

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export function pageOf<T>(rows: T[], page: number): T[] {
  return rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
}

/** Places shown on a card: the listed places, then any governorate not already named in them. */
export function displayPlaces(locations: string[], governorateNames: string[]): string[] {
  const extra = governorateNames.filter((g) => !locations.some((l) => normalizeText(l).includes(normalizeText(g))));
  return [...new Set([...locations, ...extra])];
}
