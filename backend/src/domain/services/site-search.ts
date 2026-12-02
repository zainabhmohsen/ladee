import { Provider, servicesFor } from '../entities/provider.entity';
import { PageSection } from '../entities/page.entity';
import { Locale, LocalizedText } from '../shared/locale';

export type SearchHitKind = 'guide' | 'directory' | 'provider';

export interface SearchHit {
  title: string;
  /** A short piece of the matching text. */
  snippet: string;
  /** Site path without the language, e.g. "/treatments#site-topic-4". */
  href: string;
  kind: SearchHitKind;
  score: number;
}

export interface SearchablePage {
  path: string;
  title: string;
  sections: PageSection[];
}

export interface SearchableCategory {
  key: string;
  name: LocalizedText;
}

export interface SearchCorpus {
  pages: SearchablePage[];
  categories: SearchableCategory[];
  governorates: Map<string, LocalizedText>;
  providers: Provider[];
}

/** Pages that only point elsewhere; the old search left them out too. */
const SKIPPED_PATHS = new Set(['/medical-services', '/specialists', '/therapies-schools', '/next-steps']);

const CATEGORY_ALIASES: Record<string, string> = {
  'ketogenic-diet-directory': 'ketogenic diet modified Atkins epilepsy diets feeding nutrition',
  'transition-directory': 'adult care adult epilepsy transition',
  'genetics-directory': 'genetic testing genetics tests counseling',
};

const GENERAL_ADULT_CARE =
  /^(adult care|transition to adult care|transition to adulthood|transition|passage aux soins adultes|soins adultes|الانتقال إلى رعاية البالغين|رعاية البالغين)$/;

/** Lower case, no accents or Arabic vowel marks, alef and ya forms folded, punctuation as spaces. */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .toLowerCase()
    .trim();
}

function snippet(body: string, query: string): string {
  const term = query.split(' ')[0] ?? '';
  const at = normalizeForSearch(body).indexOf(term);
  const start = Math.max(0, at - 42);
  return (start ? '…' : '') + body.slice(start, start + 155) + (body.length > start + 155 ? '…' : '');
}

/**
 * Finds pages, directory sections and providers matching what the reader typed.
 * Same scoring as the original site: every word must appear; exact and leading title
 * matches rank first; directory sections and providers get a small lift.
 */
export function searchSite(corpus: SearchCorpus, rawQuery: string, locale: Locale, limit = 60): SearchHit[] {
  const query = normalizeForSearch(rawQuery);
  if (query.length < 2) return [];
  const tokens = query.split(' ');
  const hits: SearchHit[] = [];

  const add = (title: string, body: string, href: string, kind: SearchHitKind, aliases = '', boost = 0) => {
    const head = normalizeForSearch(title);
    const alias = normalizeForSearch(aliases);
    const content = normalizeForSearch(body);
    if (!tokens.every((t) => head.includes(t) || alias.includes(t) || content.includes(t))) return;
    const score =
      (head === query ? 100 : head.startsWith(query) ? 60 : head.includes(query) ? 45 : alias.includes(query) ? 35 : content.includes(query) ? 15 : 0) + boost;
    hits.push({ title, snippet: snippet(body, query), href, kind, score });
  };

  const generalAdultCare = GENERAL_ADULT_CARE.test(query);
  for (const page of corpus.pages) {
    if (SKIPPED_PATHS.has(page.path)) continue;
    const adultBoost = page.path === '/transition-to-adult-care' ? (generalAdultCare ? 120 : 5) : 0;
    const intro = page.sections.slice(0, 2).map((s) => s.text).join(' ');
    add(page.title, intro || page.title, page.path, 'guide', adultBoost === 120 ? query : '', adultBoost);
    for (const s of page.sections) {
      if (!s.anchor || !s.heading) continue;
      add(s.heading, `${page.title} ${s.text}`.trim(), `${page.path}#${s.anchor}`, 'guide', '', adultBoost === 5 ? 5 : 0);
    }
  }

  for (const c of corpus.categories) {
    const title = c.name[locale] || c.name.en;
    add(title, title, `/services#${c.key}`, 'directory', [c.name.en, c.name.ar, c.name.fr, CATEGORY_ALIASES[c.key] ?? ''].join(' '), 18);
  }

  const categoryName = new Map(corpus.categories.map((c) => [c.key, c.name[locale] || c.name.en]));
  for (const p of corpus.providers) {
    const main = p.categories[0];
    if (!main) continue;
    const governorates = p.governorates.map((g) => corpus.governorates.get(g)?.[locale]).filter(Boolean);
    const body = [categoryName.get(main), ...servicesFor(p, locale), ...(locale === 'en' ? [] : p.serviceTexts), ...p.locations, ...governorates, ...p.phones, ...p.emails].filter(Boolean).join(' · ');
    add(p.name, body, `/services?provider=${encodeURIComponent(p.code)}#${main}`, 'provider', p.aliases.join(' '), 10);
  }

  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
