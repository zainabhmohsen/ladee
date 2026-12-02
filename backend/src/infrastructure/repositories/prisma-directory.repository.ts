import { Injectable } from '@nestjs/common';
import { Provider } from '../../domain/entities/provider.entity';
import { Prisma } from '@prisma/client';
import { DirectoryRepository, NamedKey } from '../../domain/repositories/directory.repository';
import { LocalizedText } from '../../domain/shared/locale';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaDirectoryRepository implements DirectoryRepository {
  constructor(private readonly db: PrismaService) {}

  async categories(): Promise<NamedKey[]> {
    const rows = await this.db.providerCategory.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => ({ key: r.key, name: { en: r.nameEn, ar: r.nameAr, fr: r.nameFr } }));
  }

  async governorates(): Promise<NamedKey[]> {
    const rows = await this.db.governorate.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => ({ key: r.key, name: { en: r.nameEn, ar: r.nameAr, fr: r.nameFr } }));
  }

  async providers(categoryKey?: string): Promise<Provider[]> {
    return this.query({ published: true, ...(categoryKey ? { categories: { some: { categoryKey } } } : {}) });
  }

  allProviders(): Promise<Provider[]> {
    return this.query({});
  }

  async findProvider(code: string): Promise<Provider | null> {
    return (await this.query({ code }))[0] ?? null;
  }

  async nextProviderCode(): Promise<string> {
    const codes = await this.db.provider.findMany({ select: { code: true } });
    const max = Math.max(0, ...codes.map((c) => Number(/^P(\d+)$/.exec(c.code)?.[1] ?? 0)));
    return `P${String(max + 1).padStart(4, '0')}`;
  }

  async saveProvider(p: Provider, now: Date): Promise<void> {
    const data = {
      code: p.code,
      name: p.name,
      sortName: p.sortName,
      aliases: p.aliases,
      serviceTexts: p.serviceTexts,
      serviceTextsAr: p.serviceTextsAr,
      serviceTextsFr: p.serviceTextsFr,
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
      published: p.published,
      updatedAt: now,
    };
    await this.db.$transaction([
      this.db.provider.upsert({ where: { id: p.id }, create: { id: p.id, createdAt: now, ...data }, update: data }),
      this.db.providerCategoryOnProvider.deleteMany({ where: { providerId: p.id } }),
      this.db.governorateOnProvider.deleteMany({ where: { providerId: p.id } }),
      this.db.providerCategoryOnProvider.createMany({ data: p.categories.map((categoryKey, position) => ({ providerId: p.id, categoryKey, position })) }),
      this.db.governorateOnProvider.createMany({ data: p.governorates.map((governorateKey, position) => ({ providerId: p.id, governorateKey, position })) }),
    ]);
  }

  async deleteProvider(code: string): Promise<boolean> {
    return (await this.db.provider.deleteMany({ where: { code } })).count > 0;
  }

  async saveCategoryName(key: string, name: LocalizedText): Promise<boolean> {
    return (await this.db.providerCategory.updateMany({ where: { key }, data: { nameEn: name.en, nameAr: name.ar, nameFr: name.fr } })).count > 0;
  }

  private async query(where: Prisma.ProviderWhereInput): Promise<Provider[]> {
    const rows = await this.db.provider.findMany({
      where,
      include: { categories: { orderBy: { position: 'asc' } }, governorates: { orderBy: { position: 'asc' } } },
    });
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      sortName: r.sortName,
      aliases: r.aliases,
      categories: r.categories.map((c) => c.categoryKey),
      governorates: r.governorates.map((g) => g.governorateKey),
      serviceTexts: r.serviceTexts,
      serviceTextsAr: r.serviceTextsAr ?? [],
      serviceTextsFr: r.serviceTextsFr ?? [],
      locations: r.locations,
      searchLocations: r.searchLocations,
      regions: r.regions,
      phones: r.phones,
      phoneNotes: r.phoneNotes,
      emails: r.emails,
      websites: r.websites,
      notes: { en: r.notesEn, ar: r.notesAr, fr: r.notesFr },
      websiteOnly: r.websiteOnly,
      officialListing: r.officialListing,
      published: r.published,
    }));
  }
}
