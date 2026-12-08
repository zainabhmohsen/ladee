import { Injectable } from '@nestjs/common';
import { GroupRequest } from '../../domain/entities/group-request.entity';
import { GroupRequestRepository, GroupRequestRow } from '../../domain/repositories/group-request.repository';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaGroupRequestRepository implements GroupRequestRepository {
  constructor(private readonly db: PrismaService) {}

  async add(r: GroupRequest): Promise<void> {
    await this.db.groupRequest.create({ data: { id: r.id, name: r.name, contact: r.contact, groupKey: r.group, locale: r.locale, createdAt: r.createdAt } });
  }

  list(limit: number): Promise<GroupRequestRow[]> {
    return this.db.groupRequest.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
  }

  async setHandled(id: string, at: Date | null): Promise<boolean> {
    return (await this.db.groupRequest.updateMany({ where: { id }, data: { handledAt: at } })).count > 0;
  }

  countOpen(): Promise<number> {
    return this.db.groupRequest.count({ where: { handledAt: null } });
  }
}
