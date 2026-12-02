import { Admin } from '../entities/admin.entity';

export const ADMIN_REPOSITORY = Symbol('AdminRepository');

export interface AdminRepository {
  findByEmail(email: string): Promise<Admin | null>;
  findById(id: string): Promise<Admin | null>;
  recordLogin(id: string, at: Date): Promise<void>;
}
