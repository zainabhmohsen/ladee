import { Injectable } from '@nestjs/common';
import { NavLink, SiteRepository } from '../../domain/repositories/site.repository';
import { LocalizedText } from '../../domain/shared/locale';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaSiteRepository implements SiteRepository {
  constructor(private readonly db: PrismaService) {}

  async navLinks(): Promise<NavLink[]> {
    const rows = await this.db.navLink.findMany({ orderBy: [{ area: 'asc' }, { sortOrder: 'asc' }] });
    return rows.map((r) => ({ id: r.id, area: r.area, href: r.href, style: r.style, label: { en: r.labelEn, ar: r.labelAr, fr: r.labelFr } }));
  }

  async uiTexts(): Promise<Map<string, LocalizedText>> {
    const rows = await this.db.uiText.findMany();
    return new Map(rows.map((r) => [r.key, { en: r.en, ar: r.ar, fr: r.fr }]));
  }

  async flag(key: string): Promise<boolean> {
    const row = await this.db.setting.findUnique({ where: { key } });
    return row?.value === true;
  }

  async setFlag(key: string, value: boolean): Promise<void> {
    await this.db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }

  async findNavLink(id: string): Promise<NavLink | null> {
    const r = await this.db.navLink.findUnique({ where: { id } });
    return r && { id: r.id, area: r.area, href: r.href, style: r.style, label: { en: r.labelEn, ar: r.labelAr, fr: r.labelFr } };
  }

  async saveNavLink(link: NavLink): Promise<void> {
    await this.db.navLink.update({ where: { id: link.id }, data: { href: link.href, labelEn: link.label.en, labelAr: link.label.ar, labelFr: link.label.fr } });
  }

  async saveUiText(key: string, text: LocalizedText): Promise<void> {
    await this.db.uiText.update({ where: { key }, data: text });
  }
}
