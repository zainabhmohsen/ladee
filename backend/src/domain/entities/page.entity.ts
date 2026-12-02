import { ValidationError } from '../errors/domain.errors';
import { Locale } from '../shared/locale';

export const SLUG_MAX = 80;
export const TITLE_MAX = 300;
export const HTML_MAX = 2_000_000;
export const PAGE_LAYOUTS = ['site', 'printable'] as const;
export type PageLayout = (typeof PAGE_LAYOUTS)[number];

/** A heading in a page body and the text under it, used by site search. */
export interface PageSection {
  /** The heading's id, so search can link straight to it; null for text before the first heading. */
  anchor: string | null;
  heading: string;
  text: string;
}

export interface PageTranslation {
  locale: Locale;
  title: string;
  html: string;
  sections: PageSection[];
  updatedAt: Date;
}

interface PageProps {
  id: string;
  slug: string;
  layout: PageLayout;
  styleProfile: string;
  mainClass: string;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
  translations: Map<Locale, PageTranslation>;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STYLE_PROFILE = /^[a-z0-9-]{1,40}$/;
// Page bodies are written by the site's editors, but they are shown to everyone: no scripts,
// no inline event handlers, no javascript: links. Interactive parts belong in the site's code.
const UNSAFE_HTML = /<\s*(script|iframe|object|embed)\b|<[^>]*\son[a-z]+\s*=|<[^>]*(?:href|src)\s*=\s*["']?\s*javascript:/i;

/** One page of the site, with its text in up to three languages. */
export class Page {
  private constructor(private props: PageProps) {}

  static create(input: { id: string; slug: string; layout?: PageLayout; styleProfile?: string; mainClass?: string; now: Date }): Page {
    return new Page({
      id: input.id,
      slug: Page.checkSlug(input.slug),
      layout: input.layout ?? 'site',
      styleProfile: Page.checkStyleProfile(input.styleProfile ?? 'standard'),
      mainClass: (input.mainClass ?? 'page').trim(),
      published: true,
      createdAt: input.now,
      updatedAt: input.now,
      translations: new Map(),
    });
  }

  /** Rebuilds a page read back from storage. */
  static restore(props: Omit<PageProps, 'translations'> & { translations: PageTranslation[] }): Page {
    return new Page({ ...props, translations: new Map(props.translations.map((t) => [t.locale, t])) });
  }

  static checkSlug(slug: string): string {
    const s = slug.trim();
    if (!SLUG.test(s) || s.length > SLUG_MAX) throw new ValidationError('A page address uses lowercase letters, digits and dashes only');
    return s;
  }

  private static checkStyleProfile(profile: string): string {
    if (!STYLE_PROFILE.test(profile)) throw new ValidationError('Unknown style profile');
    return profile;
  }

  /** Sets the page's text in one language. Sections come from the HTML (see HtmlSectionReader). */
  setTranslation(locale: Locale, input: { title: string; html: string; sections: PageSection[] }, now: Date): void {
    const title = input.title.replace(/\s+/g, ' ').trim();
    const html = input.html.trim();
    if (!title) throw new ValidationError('Every page needs a title');
    if (title.length > TITLE_MAX) throw new ValidationError(`The title is longer than ${TITLE_MAX} characters`);
    if (!html) throw new ValidationError('The page has no content');
    if (html.length > HTML_MAX) throw new ValidationError('The page is too large');
    if (UNSAFE_HTML.test(html)) throw new ValidationError('Page content cannot contain scripts or event handlers');
    this.props.translations.set(locale, { locale, title, html, sections: input.sections, updatedAt: now });
    this.props.updatedAt = now;
  }

  setPublished(published: boolean, now: Date): void {
    this.props.published = published;
    this.props.updatedAt = now;
  }

  /** The text in the reader's language, else English, else Arabic. */
  translationFor(locale: Locale): PageTranslation | null {
    const t = this.props.translations;
    return t.get(locale) ?? t.get('en') ?? t.get('ar') ?? t.get('fr') ?? null;
  }

  get id() { return this.props.id; }
  get slug() { return this.props.slug; }
  /** The site path without the language: "/" for the home page. */
  get path() { return this.props.slug === 'home' ? '/' : `/${this.props.slug}`; }
  get layout() { return this.props.layout; }
  get styleProfile() { return this.props.styleProfile; }
  get mainClass() { return this.props.mainClass; }
  get published() { return this.props.published; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get translations(): PageTranslation[] { return [...this.props.translations.values()]; }
}
