import { Page, PageLayout } from '../../domain/entities/page.entity';
import { Locale } from '../../domain/shared/locale';

export interface PageView {
  slug: string;
  path: string;
  layout: PageLayout;
  styleProfile: string;
  mainClass: string;
  /** The language asked for. */
  locale: Locale;
  /** The language the text is really in (differs when a translation is missing). */
  contentLocale: Locale;
  title: string;
  html: string;
  updatedAt: string;
}

export function toPageView(page: Page, locale: Locale): PageView | null {
  const t = page.translationFor(locale);
  if (!t) return null;
  return {
    slug: page.slug,
    path: page.path,
    layout: page.layout,
    styleProfile: page.styleProfile,
    mainClass: page.mainClass,
    locale,
    contentLocale: t.locale,
    title: t.title,
    html: t.html,
    updatedAt: (t.updatedAt > page.updatedAt ? t.updatedAt : page.updatedAt).toISOString(),
  };
}
