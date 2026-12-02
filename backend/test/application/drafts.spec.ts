import { describe, expect, it } from 'vitest';
import { ManageDraftsUseCase } from '../../src/application/use-cases/admin/manage-drafts.use-case';
import { ManagePagesUseCase } from '../../src/application/use-cases/admin/manage-pages.use-case';
import { ManageSiteUseCase } from '../../src/application/use-cases/admin/manage-site.use-case';
import { Page } from '../../src/domain/entities/page.entity';
import { NotFoundError } from '../../src/domain/errors/domain.errors';
import { NodeHtmlSectionReader } from '../../src/infrastructure/html/node-html-section-reader';
import { FixedClock, InMemoryDrafts, InMemoryPages, InMemorySite, tri } from '../fakes';

const now = new Date('2026-12-01T10:00:00Z');
const LINK = '00000000-0000-4000-8000-000000000001';

async function setup() {
  const pages = new InMemoryPages();
  const page = Page.create({ id: 'p', slug: 'about', now });
  page.setTranslation('en', { title: 'About', html: '<p>Live</p>', sections: [] }, now);
  page.setTranslation('ar', { title: 'من نحن', html: '<p>مباشر</p>', sections: [] }, now);
  await pages.save(page);
  const site = new InMemorySite({}, [{ id: LINK, area: 'header', href: '/about', style: 'plain', label: tri('About') }], new Map([['nav.menu', tri('Menu')]]));
  const drafts = new InMemoryDrafts();
  const uc = new ManageDraftsUseCase(drafts, new ManagePagesUseCase(pages, new NodeHtmlSectionReader(), new FixedClock()), new ManageSiteUseCase(site), new FixedClock());
  return { pages, site, drafts, uc };
}

describe('editor drafts', () => {
  it('keeps changes out of the live site until published', async () => {
    const { pages, site, uc } = await setup();
    await uc.savePage('about', { en: { title: 'About', html: '<p>Draft</p>' } });
    await uc.savePage('about', { ar: { title: 'من نحن', html: '<p>مسودة</p>' } });
    await uc.saveNavLink(LINK, tri('About us', 'من نحن', 'À propos'));
    await uc.saveText('nav.menu', tri('Menu', 'القائمة', 'Menu'));
    expect((await pages.findBySlug('about'))!.translationFor('en')!.html).toBe('<p>Live</p>');
    const list = await uc.list();
    expect(list.map((d) => d.key).sort()).toEqual([`nav:${LINK}`, 'page:about', 'text:nav.menu']);
    expect(Object.keys(list.find((d) => d.kind === 'page')!.value as object).sort()).toEqual(['ar', 'en']);

    const r = await uc.publish();
    expect(r).toEqual({ published: 3, failed: [] });
    const live = (await pages.findBySlug('about'))!;
    expect(live.translationFor('en')!.html).toBe('<p>Draft</p>');
    expect(live.translationFor('ar')!.html).toBe('<p>مسودة</p>');
    expect(site.links[0]!.label.ar).toBe('من نحن');
    expect(site.texts.get('nav.menu')!.ar).toBe('القائمة');
    expect(await uc.list()).toEqual([]);
  });

  it('keeps a draft that breaks the rules, with the reason', async () => {
    const { uc } = await setup();
    await uc.savePage('about', { en: { title: 'About', html: '<p onclick="x()">bad</p>' } });
    await uc.saveText('nav.menu', tri('Menu', '', 'Menu'));
    const r = await uc.publish();
    expect(r.published).toBe(0);
    expect(r.failed.map((f) => f.key).sort()).toEqual(['page:about', 'text:nav.menu']);
    expect(await uc.list()).toHaveLength(2);
  });

  it('refuses drafts for things that do not exist, and can discard everything', async () => {
    const { uc } = await setup();
    await expect(uc.savePage('nope', { en: { title: 'x', html: '<p>x</p>' } })).rejects.toBeInstanceOf(NotFoundError);
    await expect(uc.saveText('nope', tri('x'))).rejects.toBeInstanceOf(NotFoundError);
    await uc.savePage('about', { en: { title: 'About', html: '<p>Draft</p>' } });
    await uc.discardAll();
    expect(await uc.list()).toEqual([]);
  });
});
