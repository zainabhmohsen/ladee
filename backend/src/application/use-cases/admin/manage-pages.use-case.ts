import { NotFoundError } from '../../../domain/errors/domain.errors';
import { Page } from '../../../domain/entities/page.entity';
import { PageRepository } from '../../../domain/repositories/page.repository';
import { Locale } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { HtmlSectionReader } from '../../ports/html-section-reader.port';

export interface PageEditView {
  slug: string;
  path: string;
  layout: string;
  styleProfile: string;
  mainClass: string;
  published: boolean;
  updatedAt: string;
  translations: Partial<Record<Locale, { title: string; html: string; updatedAt: string }>>;
}

function toEditView(p: Page): PageEditView {
  return {
    slug: p.slug,
    path: p.path,
    layout: p.layout,
    styleProfile: p.styleProfile,
    mainClass: p.mainClass,
    published: p.published,
    updatedAt: p.updatedAt.toISOString(),
    translations: Object.fromEntries(p.translations.map((t) => [t.locale, { title: t.title, html: t.html, updatedAt: t.updatedAt.toISOString() }])),
  };
}

/** Pages in the dashboard: list them, open one with all its languages, change its text, hide or show it. */
export class ManagePagesUseCase {
  constructor(
    private readonly pages: PageRepository,
    private readonly sections: HtmlSectionReader,
    private readonly clock: Clock,
  ) {}

  async list() {
    return (await this.pages.listAll()).map((p) => ({ ...p, updatedAt: p.updatedAt.toISOString() }));
  }

  async get(slug: string): Promise<PageEditView> {
    return toEditView(await this.load(slug));
  }

  async updateTranslation(slug: string, locale: Locale, input: { title: string; html: string }): Promise<PageEditView> {
    const page = await this.load(slug);
    page.setTranslation(locale, { ...input, sections: this.sections.read(input.html) }, this.clock.now());
    await this.pages.save(page);
    return toEditView(page);
  }

  async setPublished(slug: string, published: boolean): Promise<PageEditView> {
    const page = await this.load(slug);
    page.setPublished(published, this.clock.now());
    await this.pages.save(page);
    return toEditView(page);
  }

  private async load(slug: string): Promise<Page> {
    const page = await this.pages.findBySlug(slug);
    if (!page) throw new NotFoundError('Page not found');
    return page;
  }
}
