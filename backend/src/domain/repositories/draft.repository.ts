import { Locale, LocalizedText } from '../shared/locale';

export const DRAFT_REPOSITORY = Symbol('DraftRepository');

/** A page's changed languages: only the languages that were edited are present. */
export type PageDraft = Partial<Record<Locale, { title: string; html: string }>>;

export type Draft =
  | { kind: 'page'; slug: string; value: PageDraft; updatedAt: Date }
  | { kind: 'nav'; id: string; value: { label: LocalizedText }; updatedAt: Date }
  | { kind: 'text'; key: string; value: LocalizedText; updatedAt: Date };

/** Where the editor's unpublished changes are kept. */
export interface DraftRepository {
  list(): Promise<Draft[]>;
  save(draft: Draft): Promise<void>;
  remove(draft: Pick<Draft, 'kind'> & { slug?: string; id?: string; key?: string }): Promise<void>;
  removeAll(): Promise<void>;
}

/** "page:home", "nav:<id>", "text:site.fullName". */
export function draftKey(d: { kind: Draft['kind']; slug?: string; id?: string; key?: string }): string {
  return `${d.kind}:${d.kind === 'page' ? d.slug : d.kind === 'nav' ? d.id : d.key}`;
}
