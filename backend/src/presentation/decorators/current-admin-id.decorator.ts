import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AdminRequest } from '../guards/session';

/** The signed-in admin's id. Use only on routes behind AdminGuard. */
export const CurrentAdminId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  return ctx.switchToHttp().getRequest<AdminRequest>().adminId;
});
