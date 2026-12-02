import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { TOKEN_SERVICE, TokenService } from '../../application/ports/token-service.port';
import { ADMIN_COOKIE, AdminRequest } from './session';

/** Lets a request through only with a valid dashboard session cookie. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokens: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const token = req.cookies?.[ADMIN_COOKIE];
    const adminId = token ? await this.tokens.verify(token) : null;
    if (!adminId) throw new UnauthorizedException('Please sign in');
    req.adminId = adminId;
    return true;
  }
}
