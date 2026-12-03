import { describe, expect, it } from 'vitest';
import { GetDirectoryUseCase } from '../../src/application/use-cases/directory/get-directory.use-case';
import { GetPageUseCase } from '../../src/application/use-cases/pages/get-page.use-case';
import { RequestCallbackUseCase } from '../../src/application/use-cases/registry/request-callback.use-case';
import { SearchSiteUseCase } from '../../src/application/use-cases/search/search-site.use-case';
import { Page } from '../../src/domain/entities/page.entity';
import { NotFoundError, UnavailableError, ValidationError } from '../../src/domain/errors/domain.errors';
import { SETTINGS } from '../../src/domain/repositories/site.repository';
import { NodeHtmlSectionReader } from '../../src/infrastructure/html/node-html-section-reader';
import { CountingIds, FixedClock, InMemoryCallbacks, InMemoryDirectory, InMemoryPages, InMemorySite, provider, tri } from '../fakes';

const now = new Date('2026-12-01T10:00:00Z');

async function pagesWith(html: string) {
  const pages = new InMemoryPages();
  const page = Page.create({ id: 'p', slug: 'about', now });
  page.setTranslation('en', { title: 'About', html, sections: new NodeHtmlSectionReader().read(html) }, now);
  await pages.save(page);
  return pages;
}

describe('GetPage', () => {
  it('returns the page in the closest language and says which', async () => {
    const view = await new GetPageUseCase(await pagesWith('<p>Hi</p>')).execute('about', 'ar');
    expect(view).toMatchObject({ slug: 'about', locale: 'ar', contentLocale: 'en', title: 'About' });
  });

  it('answers not found for unknown or malformed addresses', async () => {
    const uc = new GetPageUseCase(await pagesWith('<p>Hi</p>'));
    await expect(uc.execute('nope', 'en')).rejects.toBeInstanceOf(NotFoundError);
    await expect(uc.execute('../secret', 'en')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('section reader', () => {
  it('splits text under marked headings, skipping styles and drawings', () => {
    const s = new NodeHtmlSectionReader().read(
      '<span>Intro &amp; more</span><h2 id="a" data-site-search-anchor>First</h2><p>One</p><style>.x{}</style><svg><text>no</text></svg><h3 id="b" data-site-search-anchor>Second</h3><p>Two</p>',
    );
    expect(s).toEqual([
      { anchor: null, heading: '', text: 'Intro & more' },
      { anchor: 'a', heading: 'First', text: 'One' },
      { anchor: 'b', heading: 'Second', text: 'Two' },
    ]);
  });
});

describe('GetDirectory', () => {
  const dir = new InMemoryDirectory(
    [{ key: 'epilepsy-directory', name: tri('Epilepsy', 'الصرع') }, { key: 'equipment-directory', name: tri('Equipment') }],
    [{ key: 'beirut', name: tri('Beirut', 'بيروت') }],
    [
      provider({ code: 'P2', name: 'Zeina Khoury', sortName: 'Khoury' }),
      provider({ code: 'P1', name: 'Ahmad Beydoun', sortName: 'Beydoun', notes: { en: ['note'], ar: ['ملاحظة'], fr: ['note'] } }),
      provider({ code: 'P3', name: 'Chair shop', categories: ['equipment-directory'] }),
    ],
  );

  it('sorts by family name and gives notes in the reader language', async () => {
    const view = await new GetDirectoryUseCase(dir).execute('ar', 'all');
    expect(view.providers.map((p) => p.code)).toEqual(['P1', 'P3', 'P2']);
    expect(view.providers[0]!.notes).toEqual(['ملاحظة']);
    expect(view.categories[0]!.name).toBe('الصرع');
    expect(view.providers[0]).not.toHaveProperty('id');
  });

  it('gives one list for a topic page and refuses unknown ones', async () => {
    const uc = new GetDirectoryUseCase(dir);
    expect((await uc.execute('en', 'equipment-directory')).providers.map((p) => p.code)).toEqual(['P3']);
    await expect(uc.execute('en', 'nope')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('RequestCallback', () => {
  const input = { patientName: 'Rami Haddad', condition: 'Dravet syndrome', contactName: 'Rana', phone: '03 123 456', permission: true, locale: 'en' as const };

  it('is refused while requests are closed', async () => {
    const saved = new InMemoryCallbacks();
    const sent: string[] = [];
    const uc = new RequestCallbackUseCase(new InMemorySite(), saved, new CountingIds(), new FixedClock(), { newRequest: async (r) => void sent.push(r.patientName) });
    await expect(uc.execute(input)).rejects.toBeInstanceOf(UnavailableError);
    expect(saved.rows).toHaveLength(0);
    expect(sent).toEqual([]);
  });

  it('saves the request once open, and still checks it', async () => {
    const saved = new InMemoryCallbacks();
    const sent: string[] = [];
    const uc = new RequestCallbackUseCase(new InMemorySite({ [SETTINGS.callbacksOpen]: true }), saved, new CountingIds(), new FixedClock(), { newRequest: async (r) => void sent.push(r.patientName) });
    await expect(uc.execute(input)).resolves.toEqual({ received: true });
    await expect(uc.execute({ ...input, phone: 'x' })).rejects.toBeInstanceOf(ValidationError);
    expect(saved.rows.map((r) => [r.patientName, r.contactName])).toEqual([['Rami Haddad', 'Rana']]);
    expect(sent).toEqual(['Rami Haddad']);
  });

  it('keeps the request when the email fails', async () => {
    const saved = new InMemoryCallbacks();
    const uc = new RequestCallbackUseCase(new InMemorySite({ [SETTINGS.callbacksOpen]: true }), saved, new CountingIds(), new FixedClock(), { newRequest: async () => { throw new Error('mail down'); } });
    await expect(uc.execute(input)).resolves.toEqual({ received: true });
    expect(saved.rows).toHaveLength(1);
  });
});

describe('SearchSite', () => {
  it('reads the material once and reuses it for five minutes', async () => {
    const pages = await pagesWith('<h2 id="a" data-site-search-anchor>Ketogenic diet</h2><p>Food</p>');
    let reads = 0;
    const counting = { ...pages, listAll: pages.listAll.bind(pages), findBySlug: pages.findBySlug.bind(pages), listPublished: pages.listPublished.bind(pages), save: pages.save.bind(pages), searchable: (l: 'en') => (reads++, pages.searchable(l)) };
    const clock = new FixedClock();
    const uc = new SearchSiteUseCase(counting, new InMemoryDirectory(), clock);
    expect((await uc.execute('ketogenic', 'en'))[0]?.href).toBe('/about#a');
    await uc.execute('food', 'en');
    expect(reads).toBe(1);
    clock.time = new Date(now.getTime() + 6 * 60_000);
    await uc.execute('food', 'en');
    expect(reads).toBe(2);
  });
});
