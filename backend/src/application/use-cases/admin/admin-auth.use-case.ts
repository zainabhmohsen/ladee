import { UnauthorizedError } from '../../../domain/errors/domain.errors';
import { AdminRepository } from '../../../domain/repositories/admin.repository';
import { AdminView, toAdminView } from '../../dto/admin.dto';
import { Clock } from '../../ports/clock.port';
import { PasswordHasher } from '../../ports/password-hasher.port';
import { TokenService } from '../../ports/token-service.port';

export class AdminLoginUseCase {
  constructor(
    private readonly admins: AdminRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  async execute(email: string, password: string): Promise<{ token: string; admin: AdminView }> {
    const admin = await this.admins.findByEmail(email.trim().toLowerCase());
    if (!admin) {
      // Spend the same time as a real check, so a reply's speed doesn't reveal which emails exist.
      await this.hasher.hash(password);
      throw new UnauthorizedError();
    }
    if (!(await this.hasher.verify(admin.passwordHash, password))) throw new UnauthorizedError();
    await this.admins.recordLogin(admin.id, this.clock.now());
    return { token: await this.tokens.issue(admin.id), admin: toAdminView(admin) };
  }
}

export class GetCurrentAdminUseCase {
  constructor(private readonly admins: AdminRepository) {}

  async execute(adminId: string): Promise<AdminView> {
    const admin = await this.admins.findById(adminId);
    if (!admin) throw new UnauthorizedError('Please sign in again');
    return toAdminView(admin);
  }
}
