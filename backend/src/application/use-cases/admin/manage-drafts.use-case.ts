import { NotFoundError } from '../../../domain/errors/domain.errors';
import { Draft, draftKey, DraftRepository, PageDraft } from '../../../domain/repositories/draft.repository';
import { Locale, LOCALES, LocalizedText } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { ManagePagesUseCase } from './manage-pages.use-case';
import { ManageSiteUseCase } from './manage-site.use-case';

export interface DraftView {
  key: string;
  kind: Draft['kind'];
  name: string;
  value: unknown;
  updatedAt: string;
}

export interface PublishResult {
  published: number;
  failed: { key: string; message: string }[];
}

const view = (d: Draft): DraftView => ({
  key: draftKey(d),
  kind: d.kind,
  name: d.kind === 'page' ? d.slug : d.kind === 'nav' ? d.id : d.key,
  value: d.value,
  updatedAt: d.updatedAt.toISOString(),
});

/**
 * The website editor saves into drafts as you type; nothing shows on the site until "Publish".
 * Publishing applies each draft through the normal save rules (so a draft can't break a page)
 * and removes the ones that went live. A draft that fails stays, with the reason.
 */
export class ManageDraftsUseCase {
  constructor(
    private readonly drafts: DraftRepository,
    private readonly pages: ManagePagesUseCase,
    private readonly site: ManageSiteUseCase,
    private readonly clock: Clock,
  ) {}

  async list(): Promise<DraftView[]> {
    return (await this.drafts.list()).map(view);
  }

  /** Merges the given languages into the page's draft (other drafted languages are kept). */
  async savePage(slug: string, value: PageDraft): Promise<DraftView> {
    await this.pages.get(slug); // 404 for an unknown page
    const existing = (await this.drafts.list()).find((d) => d.kind === 'page' && d.slug === slug);
    const merged: PageDraft = { ...(existing?.value as PageDraft | undefined), ...value };
    const draft: Draft = { kind: 'page', slug, value: merged, updatedAt: this.clock.now() };
    await this.drafts.save(draft);
    return view(draft);
  }

  async saveNavLink(id: string, label: LocalizedText): Promise<DraftView> {
    const { links } = await this.site.overview();
    if (!links.some((l) => l.id === id)) throw new NotFoundError('Menu link not found');
    const draft: Draft = { kind: 'nav', id, value: { label }, updatedAt: this.clock.now() };
    await this.drafts.save(draft);
    return view(draft);
  }

  async saveText(key: string, text: LocalizedText): Promise<DraftView> {
    const { texts } = await this.site.overview();
    if (!texts.some((t) => t.key === key)) throw new NotFoundError('Text not found');
    const draft: Draft = { kind: 'text', key, value: text, updatedAt: this.clock.now() };
    await this.drafts.save(draft);
    return view(draft);
  }

  async discardAll(): Promise<void> {
    await this.drafts.removeAll();
  }

  async publish(): Promise<PublishResult> {
    const result: PublishResult = { published: 0, failed: [] };
    const { links } = await this.site.overview();
    for (const d of await this.drafts.list()) {
      try {
        if (d.kind === 'page') {
          for (const locale of LOCALES) {
            const t = d.value[locale as Locale];
            if (t) await this.pages.updateTranslation(d.slug, locale, t);
          }
        } else if (d.kind === 'nav') {
          const link = links.find((l) => l.id === d.id);
          if (!link) throw new NotFoundError('Menu link not found');
          await this.site.updateNavLink(d.id, { href: link.href, label: d.value.label });
        } else {
          await this.site.updateText(d.key, d.value);
        }
        await this.drafts.remove(d);
        result.published++;
      } catch (e) {
        result.failed.push({ key: draftKey(d), message: e instanceof Error ? e.message : 'Could not publish' });
      }
    }
    return result;
  }
}
