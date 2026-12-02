import { readFileSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { NodeHtmlSectionReader } from '/Users/zeinab/Documents/coding/ladee-site/backend/src/infrastructure/html/node-html-section-reader';
const SP = '/private/tmp/claude-501/-Users-zeinab-Documents-coding/6f7b9657-d8a2-4e36-91fe-cf64784ccbaa/scratchpad/';
const target = process.argv[2]; // label for the backup file
const db = new PrismaClient(); const reader = new NodeHtmlSectionReader();
const final: { slug: string; locale: 'ar' | 'fr'; title: string; html: string }[] = JSON.parse(readFileSync(SP + 'final.json', 'utf8'));
(async () => {
  const backup: unknown[] = [];
  for (const f of final) {
    const page = await db.page.findUniqueOrThrow({ where: { slug: f.slug } });
    const t = await db.pageTranslation.findUniqueOrThrow({ where: { pageId_locale: { pageId: page.id, locale: f.locale } } });
    backup.push({ slug: f.slug, locale: f.locale, title: t.title, html: t.html });
    if (/<script/i.test(f.html)) throw new Error('script in ' + f.slug);
    await db.pageTranslation.update({ where: { id: t.id }, data: { title: f.title, html: f.html, sections: reader.read(f.html) as object, updatedAt: new Date() } });
  }
  writeFileSync(SP + `backup-${target}.json`, JSON.stringify(backup));
  console.log('saved', final.length, 'translations to', target);
  await db.$disconnect();
})();
