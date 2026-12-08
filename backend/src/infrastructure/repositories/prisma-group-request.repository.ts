import { Injectable } from '@nestjs/common';
import { GroupRequest } from '../../domain/entities/group-request.entity';
import { GroupRequestRepository } from '../../domain/repositories/group-request.repository';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaGroupRequestRepository implements GroupRequestRepository {
  constructor(private readonly db: PrismaService) {}

  async add(r: GroupRequest): Promise<void> {
    await this.db.groupRequest.create({ data: { id: r.id, name: r.name, contact: r.contact, groupKey: r.group, locale: r.locale, createdAt: r.createdAt } });
  }
}
