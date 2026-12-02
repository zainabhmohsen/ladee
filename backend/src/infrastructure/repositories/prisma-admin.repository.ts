import { Injectable } from '@nestjs/common';
import { Admin } from '../../domain/entities/admin.entity';
import { AdminRepository } from '../../domain/repositories/admin.repository';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PrismaAdminRepository implements AdminRepository {
  constructor(private readonly db: PrismaService) {}

  findByEmail(email: string): Promise<Admin | null> {
    return this.db.admin.findUnique({ where: { email } });
  }

  findById(id: string): Promise<Admin | null> {
    return this.db.admin.findUnique({ where: { id } });
  }

  async recordLogin(id: string, at: Date): Promise<void> {
    await this.db.admin.update({ where: { id }, data: { lastLoginAt: at } });
  }
}
