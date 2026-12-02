import type { Directory } from "../entities/directory";
import type { Page, PageSummary } from "../entities/page";
import type { SiteChrome } from "../entities/site";
import type { Locale } from "../locale";

/** Read on the server when a page is built. */
export interface ContentRepository {
  page(slug: string, locale: Locale): Promise<Page | null>;
  pages(): Promise<PageSummary[]>;
  chrome(locale: Locale): Promise<SiteChrome>;
  directory(locale: Locale, mode: string): Promise<Directory | null>;
}
