import { Admin } from '../../domain/entities/admin.entity';

export interface AdminView {
  id: string;
  email: string;
  name: string;
}

export const toAdminView = (a: Admin): AdminView => ({ id: a.id, email: a.email, name: a.name });
