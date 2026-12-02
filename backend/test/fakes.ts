import { Draft, draftKey, DraftRepository } from '../src/domain/repositories/draft.repository';
import { Clock } from '../src/application/ports/clock.port';
import { IdGenerator } from '../src/application/ports/id-generator.port';
import { CallbackRequest } from '../src/domain/entities/callback-request.entity';
import { Page } from '../src/domain/entities/page.entity';
import { Provider } from '../src/domain/entities/provider.entity';
import { CallbackRequestRepository } from '../src/domain/repositories/callback-request.repository';
import { DirectoryRepository, NamedKey } from '../src/domain/repositories/directory.repository';
import { PageRepository } from '../src/domain/repositories/page.repository';
import { NavLink, SiteRepository } from '../src/domain/repositories/site.repository';
import { Locale, LocalizedText } from '../src/domain/shared/locale';

export class FixedClock implements Clock {
  constructor(public time = new Date('2026-12-01T10:00:00Z')) {}
  now() { return this.time; }
}

export class CountingIds implements IdGenerator {
  private n = 0;
  next() { return `00000000-0000-4000-8000-${String(++this.n).padStart(12, '0')}`; }
}

export class InMemoryPages implements PageRepository {
  readonly rows = new Map<string, Page>();
  async findBySlug(slug: string) { return this.rows.get(slug) ?? null; }
  async listAll() {
    return [...this.rows.values()].map((p) => ({
      slug: p.slug, path: p.path, layout: p.layout, published: p.published, updatedAt: p.updatedAt,
      titles: Object.fromEntries(p.translations.map((t) => [t.locale, t.title])),
    }));
  }
  async listPublished() {
    return [...this.rows.values()].filter((p) => p.published).map((p) => ({ slug: p.slug, path: p.path, layout: p.layout, updatedAt: p.updatedAt }));
  }
  async searchable(locale: Locale) {
    return [...this.rows.values()].map((p) => {
      const t = p.translationFor(locale)!;
      return { path: p.path, title: t.title, sections: t.sections };
    });
  }
  async save(page: Page) { this.rows.set(page.slug, page); }
}

export class InMemorySite implements SiteRepository {
  constructor(
    public flags: Record<string, boolean> = {},
    public links: NavLink[] = [],
    public texts = new Map<string, LocalizedText>(),
  ) {}
  async navLinks() { return this.links; }
  async uiTexts() { return this.texts; }
  async flag(key: string) { return this.flags[key] === true; }
  async setFlag(key: string, value: boolean) { this.flags[key] = value; }
  async findNavLink(id: string) { return this.links.find((l) => l.id === id) ?? null; }
  async saveNavLink(link: NavLink) { this.links = this.links.map((l) => (l.id === link.id ? link : l)); }
  async saveUiText(key: string, text: LocalizedText) { this.texts.set(key, text); }
}

export class InMemoryDirectory implements DirectoryRepository {
  constructor(
    public cats: NamedKey[] = [],
    public govs: NamedKey[] = [],
    public rows: Provider[] = [],
  ) {}
  async categories() { return this.cats; }
  async governorates() { return this.govs; }
  async providers(categoryKey?: string) { return this.rows.filter((r) => r.published && (!categoryKey || r.categories.includes(categoryKey))); }
  async allProviders() { return this.rows; }
  async findProvider(code: string) { return this.rows.find((r) => r.code === code) ?? null; }
  async nextProviderCode() { return `P${String(this.rows.length + 1).padStart(4, '0')}`; }
  async saveProvider(p: Provider) { this.rows = [...this.rows.filter((r) => r.id !== p.id), p]; }
  async deleteProvider(code: string) { const n = this.rows.length; this.rows = this.rows.filter((r) => r.code !== code); return this.rows.length < n; }
  async saveCategoryName(key: string, name: LocalizedText) { const c = this.cats.find((x) => x.key === key); if (c) c.name = name; return !!c; }
}

export class InMemoryCallbacks implements CallbackRequestRepository {
  readonly rows: CallbackRequest[] = [];
  readonly handled = new Map<string, Date | null>();
  async add(r: CallbackRequest) { this.rows.push(r); }
  async list() { return this.rows.map((r) => ({ id: r.id, patientName: r.patientName, condition: r.condition, contactName: r.contactName, phone: r.phone, locale: r.locale, createdAt: r.createdAt, handledAt: this.handled.get(r.id) ?? null })); }
  async setHandled(id: string, at: Date | null) { if (!this.rows.some((r) => r.id === id)) return false; this.handled.set(id, at); return true; }
  async countOpen() { return this.rows.filter((r) => !this.handled.get(r.id)).length; }
}

export function provider(over: Partial<Provider> & { code: string; name: string }): Provider {
  return {
    id: over.code,
    sortName: over.name,
    aliases: [],
    categories: ['epilepsy-directory'],
    governorates: ['beirut'],
    serviceTexts: [],
    serviceTextsAr: [],
    serviceTextsFr: [],
    locations: [],
    searchLocations: [],
    regions: [],
    phones: [],
    phoneNotes: [],
    emails: [],
    websites: [],
    notes: { en: [], ar: [], fr: [] },
    websiteOnly: false,
    officialListing: false,
    published: true,
    ...over,
  };
}

export const tri = (en: string, ar = en, fr = en): LocalizedText => ({ en, ar, fr });

export class InMemoryDrafts implements DraftRepository {
  readonly rows = new Map<string, Draft>();
  async list() { return [...this.rows.values()]; }
  async save(d: Draft) { this.rows.set(draftKey(d), d); }
  async remove(d: Parameters<DraftRepository['remove']>[0]) { this.rows.delete(draftKey(d)); }
  async removeAll() { this.rows.clear(); }
}
