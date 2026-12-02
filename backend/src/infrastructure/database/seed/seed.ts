// Fills the database with the content imported from the original static site (./data, imported once
// from the Nov 27 static site). Safe to run again: by default it only adds what is missing, so text
// changed later (e.g. from a dashboard) is kept.
//
//   npm run seed              add missing pages, links, texts, directory entries and settings
//   npm run seed -- --reset   replace everything with the imported content (asks no questions)

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Page, PageLayout } from '../../../domain/entities/page.entity';
import { SETTINGS } from '../../../domain/repositories/site.repository';
import { LOCALES, Locale, LocalizedText } from '../../../domain/shared/locale';
import { NodeHtmlSectionReader } from '../../html/node-html-section-reader';
import { PrismaPageRepository } from '../../repositories/prisma-page.repository';
import { PrismaService } from '../prisma.service';

interface SeedPage {
  slug: string;
  layout: PageLayout;
  styleProfile: string;
  mainClass: string;
  translations: Record<Locale, { title: string; html: string }>;
}
interface SeedNav {
  area: 'header' | 'footer';
  href: string;
  style: 'plain' | 'join' | 'donate';
  sortOrder: number;
  label: LocalizedText;
}
interface SeedDirectory {
  categories: { key: string; sortOrder: number; name: LocalizedText }[];
  governorates: { key: string; sortOrder: number; name: LocalizedText }[];
  providers: {
    code: string;
    name: string;
    sortName: string;
    aliases: string[];
    categories: string[];
    governorates: string[];
    serviceTexts: string[];
    locations: string[];
    searchLocations: string[];
    regions: string[];
    phones: string[];
    phoneNotes: string[];
    emails: string[];
    websites: string[];
    notes: Record<Locale, string[]>;
    websiteOnly: boolean;
    officialListing: boolean;
  }[];
}

const read = <T>(name: string): T => JSON.parse(readFileSync(join(__dirname, 'data', name), 'utf8')) as T;
const reset = process.argv.includes('--reset');
const db = new PrismaService();
const now = new Date();

async function seedPages() {
  const pages = read<SeedPage[]>('pages.json');
  const repo = new PrismaPageRepository(db);
  const reader = new NodeHtmlSectionReader();
  let added = 0;
  for (const p of pages) {
    const existing = await repo.findBySlug(p.slug);
    if (existing && !reset) continue;
    const page = existing ?? Page.create({ id: randomUUID(), slug: p.slug, layout: p.layout, styleProfile: p.styleProfile, mainClass: p.mainClass, now });
    if (existing) {
      await db.page.update({ where: { id: existing.id }, data: { layout: p.layout, styleProfile: p.styleProfile, mainClass: p.mainClass } });
    }
    for (const locale of LOCALES) {
      const t = p.translations[locale];
      page.setTranslation(locale, { title: t.title, html: t.html, sections: reader.read(t.html) }, now);
    }
    await repo.save(page);
    added++;
  }
  return `pages ${added}/${pages.length}`;
}

async function seedNavigation() {
  const links = read<SeedNav[]>('navigation.json');
  if (!reset && (await db.navLink.count()) > 0) return 'navigation kept';
  await db.$transaction([
    db.navLink.deleteMany(),
    db.navLink.createMany({
      data: links.map((l) => ({ id: randomUUID(), area: l.area, href: l.href, style: l.style, sortOrder: l.sortOrder, labelEn: l.label.en, labelAr: l.label.ar, labelFr: l.label.fr })),
    }),
  ]);
  return `navigation ${links.length}`;
}

async function seedTexts() {
  const texts = { ...read<Record<string, LocalizedText>>('ui-text.json') };
  for (const [path, label] of Object.entries(read<Record<string, LocalizedText>>('return-labels.json'))) texts[`return:${path}`] = label;
  let n = 0;
  for (const [key, t] of Object.entries(texts)) {
    if (reset) await db.uiText.upsert({ where: { key }, create: { key, ...t }, update: t });
    else if (!(await db.uiText.findUnique({ where: { key } }))) await db.uiText.create({ data: { key, ...t } });
    else continue;
    n++;
  }
  return `texts ${n}/${Object.keys(texts).length}`;
}

async function seedDirectory() {
  const d = read<SeedDirectory>('directory.json');
  const names = (n: LocalizedText) => ({ nameEn: n.en, nameAr: n.ar, nameFr: n.fr });
  for (const c of d.categories) {
    const data = { sortOrder: c.sortOrder, ...names(c.name) };
    await db.providerCategory.upsert({ where: { key: c.key }, create: { key: c.key, ...data }, update: reset ? data : {} });
  }
  for (const g of d.governorates) {
    const data = { sortOrder: g.sortOrder, ...names(g.name) };
    await db.governorate.upsert({ where: { key: g.key }, create: { key: g.key, ...data }, update: reset ? data : {} });
  }
  if (reset) await db.provider.deleteMany();
  const known = new Set((await db.provider.findMany({ select: { code: true } })).map((p) => p.code));
  const fresh = d.providers.filter((p) => !known.has(p.code));
  for (const p of fresh) {
    const id = randomUUID();
    await db.provider.create({
      data: {
        id,
        code: p.code,
        name: p.name,
        sortName: p.sortName,
        aliases: p.aliases,
        serviceTexts: p.serviceTexts,
        locations: p.locations,
        searchLocations: p.searchLocations,
        regions: p.regions,
        phones: p.phones,
        phoneNotes: p.phoneNotes,
        emails: p.emails,
        websites: p.websites,
        notesEn: p.notes.en,
        notesAr: p.notes.ar,
        notesFr: p.notes.fr,
        websiteOnly: p.websiteOnly,
        officialListing: p.officialListing,
        createdAt: now,
        updatedAt: now,
        categories: { create: p.categories.map((categoryKey, position) => ({ categoryKey, position })) },
        governorates: { create: p.governorates.map((governorateKey, position) => ({ governorateKey, position })) },
      },
    });
  }
  return `providers ${fresh.length}/${d.providers.length}`;
}

async function seedSettings() {
  // The Join form (patient's name + phone) is open; it can be closed again in the dashboard.
  await db.setting.upsert({ where: { key: SETTINGS.callbacksOpen }, create: { key: SETTINGS.callbacksOpen, value: true }, update: {} });
  return 'settings ok';
}

async function main() {
  const steps = [seedPages, seedNavigation, seedTexts, seedDirectory, seedSettings];
  for (const step of steps) console.log(await step());
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
