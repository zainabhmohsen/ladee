import { Injectable } from '@nestjs/common';
import { Draft, draftKey, DraftRepository } from '../../domain/repositories/draft.repository';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaDraftRepository implements DraftRepository {
  constructor(private readonly db: PrismaService) {}

  async list(): Promise<Draft[]> {
    const rows = await this.db.draft.findMany({ orderBy: { updatedAt: 'asc' } });
    return rows.map((r) => {
      const at = r.key.indexOf(':');
      const kind = r.key.slice(0, at);
      const name = r.key.slice(at + 1);
      if (kind === 'page') return { kind, slug: name, value: r.value, updatedAt: r.updatedAt } as Draft;
      if (kind === 'nav') return { kind, id: name, value: r.value, updatedAt: r.updatedAt } as Draft;
      return { kind: 'text', key: name, value: r.value, updatedAt: r.updatedAt } as Draft;
    });
  }

  async save(d: Draft): Promise<void> {
    const key = draftKey(d);
    const value = d.value as object;
    await this.db.draft.upsert({ where: { key }, create: { key, value, updatedAt: d.updatedAt }, update: { value, updatedAt: d.updatedAt } });
  }

  async remove(d: Parameters<DraftRepository['remove']>[0]): Promise<void> {
    await this.db.draft.deleteMany({ where: { key: draftKey(d) } });
  }

  async removeAll(): Promise<void> {
    await this.db.draft.deleteMany({});
  }
}
