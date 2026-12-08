import { JOIN_NOTIFIER, JoinNotifier } from './application/ports/join-notifier.port';
import { GROUP_NOTIFIER, GroupNotifier } from './application/ports/group-notifier.port';
import { RequestGroupInviteUseCase } from './application/use-cases/registry/request-group-invite.use-case';
import { ManageGroupRequestsUseCase } from './application/use-cases/admin/manage-group-requests.use-case';
import { GROUP_REQUEST_REPOSITORY, GroupRequestRepository } from './domain/repositories/group-request.repository';
import { PrismaGroupRequestRepository } from './infrastructure/repositories/prisma-group-request.repository';
import { SmtpJoinNotifier } from './infrastructure/mail/smtp-join-notifier';
import { DRAFT_REPOSITORY, DraftRepository } from './domain/repositories/draft.repository';
import { PrismaDraftRepository } from './infrastructure/repositories/prisma-draft.repository';
import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { HTML_SECTION_READER, HtmlSectionReader } from './application/ports/html-section-reader.port';
import { PASSWORD_HASHER, PasswordHasher } from './application/ports/password-hasher.port';
import { TOKEN_SERVICE, TokenService } from './application/ports/token-service.port';
import { AdminLoginUseCase, GetCurrentAdminUseCase } from './application/use-cases/admin/admin-auth.use-case';
import { ManageDraftsUseCase } from './application/use-cases/admin/manage-drafts.use-case';
import { ManageDirectoryUseCase } from './application/use-cases/admin/manage-directory.use-case';
import { ManagePagesUseCase } from './application/use-cases/admin/manage-pages.use-case';
import { ManageRegistryUseCase } from './application/use-cases/admin/manage-registry.use-case';
import { ManageSiteUseCase } from './application/use-cases/admin/manage-site.use-case';
import { ADMIN_REPOSITORY, AdminRepository } from './domain/repositories/admin.repository';
import { NodeHtmlSectionReader } from './infrastructure/html/node-html-section-reader';
import { PrismaAdminRepository } from './infrastructure/repositories/prisma-admin.repository';
import { Argon2PasswordHasher } from './infrastructure/security/argon2-password-hasher';
import { JwtTokenService } from './infrastructure/security/jwt-token.service';
import { AdminAuthController } from './presentation/controllers/admin-auth.controller';
import { AdminController } from './presentation/controllers/admin.controller';
import { AdminGuard } from './presentation/guards/admin.guard';
import { Clock, CLOCK } from './application/ports/clock.port';
import { ID_GENERATOR, IdGenerator } from './application/ports/id-generator.port';
import { GetDirectoryUseCase } from './application/use-cases/directory/get-directory.use-case';
import { GetPageUseCase } from './application/use-cases/pages/get-page.use-case';
import { ListPagesUseCase } from './application/use-cases/pages/list-pages.use-case';
import { RequestCallbackUseCase } from './application/use-cases/registry/request-callback.use-case';
import { SearchSiteUseCase } from './application/use-cases/search/search-site.use-case';
import { GetSiteChromeUseCase } from './application/use-cases/site/get-site-chrome.use-case';
import { CALLBACK_REQUEST_REPOSITORY, CallbackRequestRepository } from './domain/repositories/callback-request.repository';
import { DIRECTORY_REPOSITORY, DirectoryRepository } from './domain/repositories/directory.repository';
import { PAGE_REPOSITORY, PageRepository } from './domain/repositories/page.repository';
import { SITE_REPOSITORY, SiteRepository } from './domain/repositories/site.repository';
import { Env, ENV, loadEnv } from './infrastructure/config/env';
import { PrismaService } from './infrastructure/database/prisma.service';
import { PrismaCallbackRequestRepository } from './infrastructure/repositories/prisma-callback-request.repository';
import { PrismaDirectoryRepository } from './infrastructure/repositories/prisma-directory.repository';
import { PrismaPageRepository } from './infrastructure/repositories/prisma-page.repository';
import { PrismaSiteRepository } from './infrastructure/repositories/prisma-site.repository';
import { SystemClock } from './infrastructure/system/system-clock';
import { UuidIdGenerator } from './infrastructure/system/uuid-id-generator';
import { DirectoryController } from './presentation/controllers/directory.controller';
import { HealthController } from './presentation/controllers/health.controller';
import { PagesController } from './presentation/controllers/pages.controller';
import { RegistryController } from './presentation/controllers/registry.controller';
import { SearchController } from './presentation/controllers/search.controller';
import { SiteController } from './presentation/controllers/site.controller';
import { ErrorFilter } from './presentation/filters/domain-error.filter';
import { SameOriginMiddleware } from './presentation/middleware/same-origin.middleware';

const env = loadEnv();

@Module({
  imports: [
    JwtModule.register({ secret: env.JWT_SECRET, signOptions: { algorithm: 'HS256', expiresIn: `${env.SESSION_HOURS}h` } }),
    // 300 requests a minute per address across the API; registry requests have their own tighter limit.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
  ],
  controllers: [SiteController, PagesController, DirectoryController, SearchController, RegistryController, HealthController, AdminAuthController, AdminController],
  providers: [
    { provide: ENV, useValue: env },
    PrismaService,
    { provide: PAGE_REPOSITORY, useClass: PrismaPageRepository },
    { provide: SITE_REPOSITORY, useClass: PrismaSiteRepository },
    { provide: DIRECTORY_REPOSITORY, useClass: PrismaDirectoryRepository },
    { provide: CALLBACK_REQUEST_REPOSITORY, useClass: PrismaCallbackRequestRepository },
    { provide: DRAFT_REPOSITORY, useClass: PrismaDraftRepository },
    { provide: CLOCK, useValue: new SystemClock() },
    { provide: ID_GENERATOR, useValue: new UuidIdGenerator() },
    // Use cases are plain classes with no framework code; this is the one place that hands them their dependencies.
    { provide: GetPageUseCase, useFactory: (pages: PageRepository) => new GetPageUseCase(pages), inject: [PAGE_REPOSITORY] },
    { provide: ListPagesUseCase, useFactory: (pages: PageRepository) => new ListPagesUseCase(pages), inject: [PAGE_REPOSITORY] },
    { provide: GetSiteChromeUseCase, useFactory: (site: SiteRepository) => new GetSiteChromeUseCase(site), inject: [SITE_REPOSITORY] },
    { provide: GetDirectoryUseCase, useFactory: (d: DirectoryRepository) => new GetDirectoryUseCase(d), inject: [DIRECTORY_REPOSITORY] },
    {
      provide: SearchSiteUseCase,
      useFactory: (pages: PageRepository, d: DirectoryRepository, clock: Clock) => new SearchSiteUseCase(pages, d, clock),
      inject: [PAGE_REPOSITORY, DIRECTORY_REPOSITORY, CLOCK],
    },
    {
      provide: RequestCallbackUseCase,
      useFactory: (site: SiteRepository, requests: CallbackRequestRepository, ids: IdGenerator, clock: Clock, notifier: JoinNotifier) =>
        new RequestCallbackUseCase(site, requests, ids, clock, notifier),
      inject: [SITE_REPOSITORY, CALLBACK_REQUEST_REPOSITORY, ID_GENERATOR, CLOCK, JOIN_NOTIFIER],
    },
    { provide: JOIN_NOTIFIER, useFactory: (env: Env) => new SmtpJoinNotifier(env), inject: [ENV] },
    { provide: GROUP_NOTIFIER, useExisting: JOIN_NOTIFIER },
    { provide: GROUP_REQUEST_REPOSITORY, useClass: PrismaGroupRequestRepository },
    {
      provide: ManageGroupRequestsUseCase,
      useFactory: (r: GroupRequestRepository, c: Clock) => new ManageGroupRequestsUseCase(r, c),
      inject: [GROUP_REQUEST_REPOSITORY, CLOCK],
    },
    {
      provide: RequestGroupInviteUseCase,
      useFactory: (requests: GroupRequestRepository, ids: IdGenerator, clock: Clock, notifier: GroupNotifier) => new RequestGroupInviteUseCase(requests, ids, clock, notifier),
      inject: [GROUP_REQUEST_REPOSITORY, ID_GENERATOR, CLOCK, GROUP_NOTIFIER],
    },
    // Dashboard
    { provide: ADMIN_REPOSITORY, useClass: PrismaAdminRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: HTML_SECTION_READER, useValue: new NodeHtmlSectionReader() },
    {
      provide: AdminLoginUseCase,
      useFactory: (a: AdminRepository, h: PasswordHasher, t: TokenService, c: Clock) => new AdminLoginUseCase(a, h, t, c),
      inject: [ADMIN_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, CLOCK],
    },
    { provide: GetCurrentAdminUseCase, useFactory: (a: AdminRepository) => new GetCurrentAdminUseCase(a), inject: [ADMIN_REPOSITORY] },
    {
      provide: ManagePagesUseCase,
      useFactory: (p: PageRepository, r: HtmlSectionReader, c: Clock) => new ManagePagesUseCase(p, r, c),
      inject: [PAGE_REPOSITORY, HTML_SECTION_READER, CLOCK],
    },
    { provide: ManageSiteUseCase, useFactory: (s: SiteRepository) => new ManageSiteUseCase(s), inject: [SITE_REPOSITORY] },
    {
      provide: ManageDirectoryUseCase,
      useFactory: (d: DirectoryRepository, ids: IdGenerator, c: Clock) => new ManageDirectoryUseCase(d, ids, c),
      inject: [DIRECTORY_REPOSITORY, ID_GENERATOR, CLOCK],
    },
    {
      provide: ManageRegistryUseCase,
      useFactory: (r: CallbackRequestRepository, c: Clock) => new ManageRegistryUseCase(r, c),
      inject: [CALLBACK_REQUEST_REPOSITORY, CLOCK],
    },
    AdminGuard,
    {
      provide: ManageDraftsUseCase,
      useFactory: (d: DraftRepository, p: ManagePagesUseCase, s: ManageSiteUseCase, c: Clock) => new ManageDraftsUseCase(d, p, s, c),
      inject: [DRAFT_REPOSITORY, ManagePagesUseCase, ManageSiteUseCase, CLOCK],
    },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: ErrorFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SameOriginMiddleware).forRoutes({ path: '{*splat}', method: RequestMethod.ALL });
  }
}
