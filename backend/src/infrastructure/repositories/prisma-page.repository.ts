import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Page, PageSection } from '../../domain/entities/page.entity';
import { PageAdminSummary, PageRepository, PageSummary } from '../../domain/repositories/page.repository';
import { SearchablePage } from '../../domain/services/site-search';
import { Locale } from '../../domain/shared/locale';
import { PrismaService } from '../database/prisma.service';

const pathOf = (slug: string) => (slug === 'home' ? '/' : `/${slug}`);

@Injectable()
export class PrismaPageRepository implements PageRepository {
  constructor(private readonly db: PrismaService) {}

  async findBySlug(slug: string): Promise<Page | null> {
    const row = await this.db.page.findUnique({ where: { slug }, include: { translations: true } });
    if (!row) return null;
    return Page.restore({
      ...row,
      translations: row.translations.map((t) => ({
        locale: t.locale,
        title: t.title,
        html: t.html,
        sections: t.sections as unknown as PageSection[],
        updatedAt: t.updatedAt,
      })),
    });
  }

  async listPublished(): Promise<PageSummary[]> {
    const rows = await this.db.page.findMany({ where: { published: true }, select: { slug: true, layout: true, updatedAt: true }, orderBy: { slug: 'asc' } });
    return rows.map((r) => ({ ...r, path: pathOf(r.slug) }));
  }

  async listAll(): Promise<PageAdminSummary[]> {
    const rows = await this.db.page.findMany({
      select: { slug: true, layout: true, published: true, updatedAt: true, translations: { select: { locale: true, title: true } } },
      orderBy: { slug: 'asc' },
    });
    return rows.map((r) => ({
      slug: r.slug,
      path: pathOf(r.slug),
      layout: r.layout,
      published: r.published,
      updatedAt: r.updatedAt,
      titles: Object.fromEntries(r.translations.map((t) => [t.locale, t.title])),
    }));
  }

  async searchable(locale: Locale): Promise<SearchablePage[]> {
    const rows = await this.db.pageTranslation.findMany({
      where: { locale, page: { published: true, layout: 'site' } },
      select: { title: true, sections: true, page: { select: { slug: true } } },
    });
    return rows.map((r) => ({ path: pathOf(r.page.slug), title: r.title, sections: r.sections as unknown as PageSection[] }));
  }

  async save(page: Page): Promise<void> {
    const fields = {
      slug: page.slug,
      layout: page.layout,
      styleProfile: page.styleProfile,
      mainClass: page.mainClass,
      published: page.published,
      updatedAt: page.updatedAt,
    };
    await this.db.$transaction(async (tx) => {
      await tx.page.upsert({ where: { id: page.id }, create: { id: page.id, createdAt: page.createdAt, ...fields }, update: fields });
      for (const t of page.translations) {
        const data = { title: t.title, html: t.html, sections: t.sections as unknown as Prisma.InputJsonValue, updatedAt: t.updatedAt };
        await tx.pageTranslation.upsert({
          where: { pageId_locale: { pageId: page.id, locale: t.locale } },
          create: { id: crypto.randomUUID(), pageId: page.id, locale: t.locale, ...data },
          update: data,
        });
      }
    });
  }
}
