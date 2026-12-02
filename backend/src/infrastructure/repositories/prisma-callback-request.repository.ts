import { Injectable } from '@nestjs/common';
import { CallbackRequest } from '../../domain/entities/callback-request.entity';
import { CallbackRequestRepository, CallbackRequestRow } from '../../domain/repositories/callback-request.repository';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaCallbackRequestRepository implements CallbackRequestRepository {
  constructor(private readonly db: PrismaService) {}

  async add(r: CallbackRequest): Promise<void> {
    await this.db.callbackRequest.create({
      data: { id: r.id, patientName: r.patientName, condition: r.condition, contactName: r.contactName, phone: r.phone, locale: r.locale, createdAt: r.createdAt },
    });
  }

  list(limit: number): Promise<CallbackRequestRow[]> {
    return this.db.callbackRequest.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
  }

  async setHandled(id: string, at: Date | null): Promise<boolean> {
    return (await this.db.callbackRequest.updateMany({ where: { id }, data: { handledAt: at } })).count > 0;
  }

  countOpen(): Promise<number> {
    return this.db.callbackRequest.count({ where: { handledAt: null } });
  }
}
