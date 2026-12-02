import { Page, PageLayout } from '../entities/page.entity';
import { SearchablePage } from '../services/site-search';
import { Locale } from '../shared/locale';

export const PAGE_REPOSITORY = Symbol('PageRepository');

export interface PageSummary {
  slug: string;
  path: string;
  layout: PageLayout;
  updatedAt: Date;
}

export interface PageAdminSummary {
  slug: string;
  path: string;
  layout: PageLayout;
  published: boolean;
  updatedAt: Date;
  titles: Partial<Record<Locale, string>>;
}

export interface PageRepository {
  /** Every page, published or not, for the dashboard. */
  listAll(): Promise<PageAdminSummary[]>;
  findBySlug(slug: string): Promise<Page | null>;
  /** Published pages, for the sitemap and for building the site ahead of time. */
  listPublished(): Promise<PageSummary[]>;
  /** Published pages' titles and sections in one language. */
  searchable(locale: Locale): Promise<SearchablePage[]>;
  save(page: Page): Promise<void>;
}
