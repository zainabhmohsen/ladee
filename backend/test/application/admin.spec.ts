import { describe, expect, it } from 'vitest';
import { PasswordHasher } from '../../src/application/ports/password-hasher.port';
import { TokenService } from '../../src/application/ports/token-service.port';
import { AdminLoginUseCase } from '../../src/application/use-cases/admin/admin-auth.use-case';
import { ManageDirectoryUseCase, ProviderInput } from '../../src/application/use-cases/admin/manage-directory.use-case';
import { ManagePagesUseCase } from '../../src/application/use-cases/admin/manage-pages.use-case';
import { ManageRegistryUseCase } from '../../src/application/use-cases/admin/manage-registry.use-case';
import { ManageSiteUseCase } from '../../src/application/use-cases/admin/manage-site.use-case';
import { Admin } from '../../src/domain/entities/admin.entity';
import { CallbackRequest } from '../../src/domain/entities/callback-request.entity';
import { Page } from '../../src/domain/entities/page.entity';
import { NotFoundError, UnauthorizedError, ValidationError } from '../../src/domain/errors/domain.errors';
import { AdminRepository } from '../../src/domain/repositories/admin.repository';
import { NodeHtmlSectionReader } from '../../src/infrastructure/html/node-html-section-reader';
import { CountingIds, FixedClock, InMemoryCallbacks, InMemoryDirectory, InMemoryPages, InMemorySite, provider, tri } from '../fakes';

const now = new Date('2026-12-01T10:00:00Z');

class FakeHasher implements PasswordHasher {
  hashed = 0;
  async hash(p: string) { this.hashed++; return `h:${p}`; }
  async verify(h: string, p: string) { return h === `h:${p}`; }
}
const tokens: TokenService = { issue: async (id) => `t:${id}`, verify: async (t) => t.slice(2) };
const admin: Admin = { id: 'a1', email: 'ed@ladee.org', name: 'Ed', passwordHash: 'h:correct horse', createdAt: now, lastLoginAt: null };
const admins: AdminRepository = {
  findByEmail: async (e) => (e === admin.email ? admin : null),
  findById: async (id) => (id === admin.id ? admin : null),
  recordLogin: async (_id, at) => void (admin.lastLoginAt = at),
};

describe('admin sign-in', () => {
  it('signs in with the right password, any email case', async () => {
    const r = await new AdminLoginUseCase(admins, new FakeHasher(), tokens, new FixedClock(now)).execute(' ED@ladee.org ', 'correct horse');
    expect(r).toEqual({ token: 't:a1', admin: { id: 'a1', email: 'ed@ladee.org', name: 'Ed' } });
    expect(admin.lastLoginAt).toEqual(now);
  });

  it('refuses wrong passwords and unknown emails the same way', async () => {
    const hasher = new FakeHasher();
    const uc = new AdminLoginUseCase(admins, hasher, tokens, new FixedClock());
    await expect(uc.execute('ed@ladee.org', 'nope')).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(uc.execute('who@x.org', 'nope')).rejects.toBeInstanceOf(UnauthorizedError);
    expect(hasher.hashed).toBe(1);
  });
});

describe('editing pages', () => {
  it('saves a language and refreshes its search sections', async () => {
    const pages = new InMemoryPages();
    const page = Page.create({ id: 'p', slug: 'about', now });
    page.setTranslation('en', { title: 'About', html: '<p>old</p>', sections: [] }, now);
    await pages.save(page);
    const uc = new ManagePagesUseCase(pages, new NodeHtmlSectionReader(), new FixedClock());
    const view = await uc.updateTranslation('about', 'fr', { title: 'À propos', html: '<h2 id="x" data-site-search-anchor>Mission</h2><p>Texte</p>' });
    expect(view.translations.fr?.title).toBe('À propos');
    expect((await pages.findBySlug('about'))!.translationFor('fr')!.sections[0]).toMatchObject({ anchor: 'x', heading: 'Mission' });
    await expect(uc.updateTranslation('about', 'en', { title: 'About', html: '<p onclick="x()">hi</p>' })).rejects.toBeInstanceOf(ValidationError);
    expect((await uc.setPublished('about', false)).published).toBe(false);
    await expect(uc.get('nope')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('menu and texts', () => {
  const link = { id: 'l1', area: 'header' as const, href: '/', style: 'plain' as const, label: tri('Home', 'الرئيسية', 'Accueil') };

  it('accepts site paths and https links only, in all three languages', async () => {
    const uc = new ManageSiteUseCase(new InMemorySite({}, [link]));
    expect((await uc.updateNavLink('l1', { href: '/registry#participation-options', label: tri('Join', 'انضموا', 'Adhérer') })).href).toBe('/registry#participation-options');
    for (const href of ['javascript:alert(1)', 'http://x.org', 'treatments', '/a b']) {
      await expect(uc.updateNavLink('l1', { href, label: link.label })).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(uc.updateNavLink('l1', { href: '/', label: tri('Home', '', 'Accueil') })).rejects.toBeInstanceOf(ValidationError);
  });

  it('changes existing texts only and flips the registry switch', async () => {
    const site = new InMemorySite({}, [], new Map([['nav.menu', tri('Menu')]]));
    const uc = new ManageSiteUseCase(site);
    expect(await uc.updateText('nav.menu', tri(' Pages ', 'الصفحات', 'Pages'))).toEqual({ key: 'nav.menu', en: 'Pages', ar: 'الصفحات', fr: 'Pages' });
    await expect(uc.updateText('made.up', tri('x'))).rejects.toBeInstanceOf(NotFoundError);
    await uc.setCallbacksOpen(true);
    expect((await uc.overview()).callbacksOpen).toBe(true);
  });
});

describe('directory', () => {
  const dir = () =>
    new InMemoryDirectory([{ key: 'epilepsy-directory', name: tri('Epilepsy') }], [{ key: 'beirut', name: tri('Beirut') }], [provider({ code: 'P0001', name: 'Old' })]);
  const input = (over: Partial<ProviderInput> = {}): ProviderInput => {
    const { id: _i, code: _c, ...rest } = provider({ code: 'x', name: '  New   Clinic ', phones: [' 01 234 567 ', ''], ...over });
    return rest;
  };

  it('adds a provider with the next code and tidy fields', async () => {
    const uc = new ManageDirectoryUseCase(dir(), new CountingIds(), new FixedClock());
    const p = await uc.create(input());
    expect(p).toMatchObject({ code: 'P0002', name: 'New Clinic', sortName: 'New Clinic', phones: ['01 234 567'] });
    expect((await uc.list()).map((x) => x.code)).toContain('P0002');
  });

  it('refuses unknown lists, bad emails and non-web links', async () => {
    const uc = new ManageDirectoryUseCase(dir(), new CountingIds(), new FixedClock());
    await expect(uc.create(input({ categories: ['nope'] }))).rejects.toBeInstanceOf(ValidationError);
    await expect(uc.create(input({ categories: [] }))).rejects.toBeInstanceOf(ValidationError);
    await expect(uc.create(input({ emails: ['not-an-email'] }))).rejects.toBeInstanceOf(ValidationError);
    await expect(uc.create(input({ websites: ['javascript:alert(1)'] }))).rejects.toBeInstanceOf(ValidationError);
  });

  it('hides from the public list but keeps it in the dashboard', async () => {
    const d = dir();
    const uc = new ManageDirectoryUseCase(d, new CountingIds(), new FixedClock());
    await uc.update('P0001', input({ published: false }));
    expect(await d.providers()).toHaveLength(0);
    expect(await uc.list()).toHaveLength(1);
    await uc.remove('P0001');
    await expect(uc.get('P0001')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('keeps the Arabic and French services when a form does not send them', async () => {
    const uc = new ManageDirectoryUseCase(dir(), new CountingIds(), new FixedClock());
    await uc.update('P0001', input({ serviceTexts: ['Neurologist'], serviceTextsAr: ['طبيب أعصاب'], serviceTextsFr: ['Neurologue'] }));
    const { serviceTextsAr: _a, serviceTextsFr: _f, ...older } = input({ serviceTexts: ['Neurologist'] });
    await uc.update('P0001', older);
    expect(await uc.get('P0001')).toMatchObject({ serviceTextsAr: ['طبيب أعصاب'], serviceTextsFr: ['Neurologue'] });
  });
});

describe('call requests', () => {
  it('lists newest requests and ticks them off', async () => {
    const repo = new InMemoryCallbacks();
    await repo.add(CallbackRequest.create({ id: 'r1', patientName: 'Rami', condition: 'Dravet syndrome', contactName: 'Rana', phone: '03 123 456', permission: true, locale: 'ar', now }));
    const uc = new ManageRegistryUseCase(repo, new FixedClock(now));
    expect(await uc.countOpen()).toBe(1);
    await uc.setHandled('r1', true);
    expect((await uc.list())[0]!.handledAt).toBe(now.toISOString());
    expect(await uc.countOpen()).toBe(0);
    await expect(uc.setHandled('nope', true)).rejects.toBeInstanceOf(NotFoundError);
  });
});
