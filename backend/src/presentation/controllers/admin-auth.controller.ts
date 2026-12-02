import { Body, Controller, Get, HttpCode, Inject, Post, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { AdminLoginUseCase, GetCurrentAdminUseCase } from '../../application/use-cases/admin/admin-auth.use-case';
import { ENV, Env } from '../../infrastructure/config/env';
import { CurrentAdminId } from '../decorators/current-admin-id.decorator';
import { AdminGuard } from '../guards/admin.guard';
import { ADMIN_COOKIE } from '../guards/session';
import { LoginBody, loginSchema } from '../validation/admin-schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('admin/auth')
export class AdminAuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly login: AdminLoginUseCase,
    private readonly current: GetCurrentAdminUseCase,
    @Inject(ENV) private readonly env: Env,
  ) {
    this.cookie = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
  }

  /** Five tries a minute per address, to slow down password guessing. */
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async signIn(@Body(new ZodValidationPipe(loginSchema)) body: LoginBody, @Res({ passthrough: true }) res: Response) {
    const { token, admin } = await this.login.execute(body.email, body.password);
    res.cookie(ADMIN_COOKIE, token, { ...this.cookie, maxAge: this.env.SESSION_HOURS * 3_600_000 });
    return { admin };
  }

  @Post('logout')
  @HttpCode(204)
  signOut(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ADMIN_COOKIE, this.cookie);
  }

  @UseGuards(AdminGuard)
  @Get('me')
  async me(@CurrentAdminId() adminId: string) {
    return { admin: await this.current.execute(adminId) };
  }
}
