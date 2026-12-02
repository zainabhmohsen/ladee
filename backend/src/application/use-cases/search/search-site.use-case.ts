import { DirectoryRepository } from '../../../domain/repositories/directory.repository';
import { PageRepository } from '../../../domain/repositories/page.repository';
import { SearchCorpus, SearchHit, searchSite } from '../../../domain/services/site-search';
import { Locale } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';

/** How long a language's search material is kept in memory before it is read again. */
export const SEARCH_CACHE_MS = 5 * 60_000;

export class SearchSiteUseCase {
  private readonly cache = new Map<Locale, { at: number; corpus: Promise<SearchCorpus> }>();

  constructor(
    private readonly pages: PageRepository,
    private readonly directory: DirectoryRepository,
    private readonly clock: Clock,
  ) {}

  async execute(query: string, locale: Locale): Promise<SearchHit[]> {
    return searchSite(await this.corpus(locale), query, locale);
  }

  private corpus(locale: Locale): Promise<SearchCorpus> {
    const now = this.clock.now().getTime();
    const hit = this.cache.get(locale);
    if (hit && now - hit.at < SEARCH_CACHE_MS) return hit.corpus;
    const corpus = this.load(locale);
    this.cache.set(locale, { at: now, corpus });
    corpus.catch(() => this.cache.delete(locale));
    return corpus;
  }

  private async load(locale: Locale): Promise<SearchCorpus> {
    const [pages, categories, governorates, providers] = await Promise.all([
      this.pages.searchable(locale),
      this.directory.categories(),
      this.directory.governorates(),
      this.directory.providers(),
    ]);
    return { pages, categories, governorates: new Map(governorates.map((g) => [g.key, g.name])), providers };
  }
}
