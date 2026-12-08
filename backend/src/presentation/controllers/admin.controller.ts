import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ManageDraftsUseCase } from '../../application/use-cases/admin/manage-drafts.use-case';
import { ManageDirectoryUseCase } from '../../application/use-cases/admin/manage-directory.use-case';
import { ManagePagesUseCase } from '../../application/use-cases/admin/manage-pages.use-case';
import { ManageGroupRequestsUseCase } from '../../application/use-cases/admin/manage-group-requests.use-case';
import { ManageRegistryUseCase } from '../../application/use-cases/admin/manage-registry.use-case';
import { ManageSiteUseCase } from '../../application/use-cases/admin/manage-site.use-case';
import { PageDraft } from '../../domain/repositories/draft.repository';
import { LocalizedText } from '../../domain/shared/locale';
import { AdminGuard } from '../guards/admin.guard';
import {
  callbacksOpenSchema,
  categoryNameSchema,
  codeParam,
  handledSchema,
  keyParam,
  localeParam,
  navDraftSchema,
  navLinkSchema,
  pageDraftSchema,
  pageTranslationSchema,
  ProviderBody,
  providerSchema,
  publishedSchema,
  slugParam,
  uiTextSchema,
} from '../validation/admin-schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

const uuid = new ParseUUIDPipe();

/** Everything the dashboard reads and changes. Every route needs a signed-in admin. */
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly pages: ManagePagesUseCase,
    private readonly site: ManageSiteUseCase,
    private readonly directory: ManageDirectoryUseCase,
    private readonly registry: ManageRegistryUseCase,
    private readonly groupRequests: ManageGroupRequestsUseCase,
    private readonly drafts: ManageDraftsUseCase,
  ) {}

  @Get('overview')
  async overview() {
    const [pages, site, providers, openRequests, openGroupRequests] = await Promise.all([
      this.pages.list(),
      this.site.overview(),
      this.directory.list(),
      this.registry.countOpen(),
      this.groupRequests.countOpen(),
    ]);
    return {
      pages: pages.length,
      hiddenPages: pages.filter((p) => !p.published).length,
      providers: providers.length,
      hiddenProviders: providers.filter((p) => !p.published).length,
      texts: site.texts.length,
      callbacksOpen: site.callbacksOpen,
      openRequests,
      openGroupRequests,
      recentPages: [...pages].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
    };
  }

  // ---- pages
  @Get('pages')
  async listPages() {
    return { pages: await this.pages.list() };
  }

  @Get('pages/:slug')
  async getPage(@Param('slug', new ZodValidationPipe(slugParam)) slug: string) {
    return { page: await this.pages.get(slug) };
  }

  @Put('pages/:slug/translations/:locale')
  async savePage(
    @Param('slug', new ZodValidationPipe(slugParam)) slug: string,
    @Param('locale', new ZodValidationPipe(localeParam)) locale: 'ar' | 'en' | 'fr',
    @Body(new ZodValidationPipe(pageTranslationSchema)) body: { title: string; html: string },
  ) {
    return { page: await this.pages.updateTranslation(slug, locale, body) };
  }

  @Patch('pages/:slug/published')
  async publishPage(@Param('slug', new ZodValidationPipe(slugParam)) slug: string, @Body(new ZodValidationPipe(publishedSchema)) body: { published: boolean }) {
    return { page: await this.pages.setPublished(slug, body.published) };
  }

  // ---- drafts (the website editor saves here; Publish makes them live)
  @Get('drafts')
  async listDrafts() {
    return { drafts: await this.drafts.list() };
  }

  @Put('drafts/pages/:slug')
  async draftPage(@Param('slug', new ZodValidationPipe(slugParam)) slug: string, @Body(new ZodValidationPipe(pageDraftSchema)) body: PageDraft) {
    return { draft: await this.drafts.savePage(slug, body) };
  }

  @Put('drafts/nav-links/:id')
  async draftLink(@Param('id', uuid) id: string, @Body(new ZodValidationPipe(navDraftSchema)) body: { label: LocalizedText }) {
    return { draft: await this.drafts.saveNavLink(id, body.label) };
  }

  @Put('drafts/texts/:key')
  async draftText(@Param('key', new ZodValidationPipe(keyParam)) key: string, @Body(new ZodValidationPipe(uiTextSchema)) body: LocalizedText) {
    return { draft: await this.drafts.saveText(key, body) };
  }

  @Delete('drafts')
  @HttpCode(204)
  async discardDrafts() {
    await this.drafts.discardAll();
  }

  @Post('drafts/publish')
  @HttpCode(200)
  async publishDrafts() {
    return this.drafts.publish();
  }

  // ---- menu, texts, registry switch
  @Get('site')
  siteContent() {
    return this.site.overview();
  }

  @Put('nav-links/:id')
  async saveLink(@Param('id', uuid) id: string, @Body(new ZodValidationPipe(navLinkSchema)) body: { label: LocalizedText; href: string }) {
    return { link: await this.site.updateNavLink(id, body) };
  }

  @Put('texts/:key')
  async saveText(@Param('key', new ZodValidationPipe(keyParam)) key: string, @Body(new ZodValidationPipe(uiTextSchema)) body: LocalizedText) {
    return { text: await this.site.updateText(key, body) };
  }

  @Put('settings/callbacks-open')
  setCallbacks(@Body(new ZodValidationPipe(callbacksOpenSchema)) body: { open: boolean }) {
    return this.site.setCallbacksOpen(body.open);
  }

  // ---- directory
  @Get('directory/lists')
  lists() {
    return this.directory.lists();
  }

  @Put('directory/categories/:key')
  async renameCategory(@Param('key', new ZodValidationPipe(keyParam)) key: string, @Body(new ZodValidationPipe(categoryNameSchema)) body: { name: LocalizedText }) {
    return { category: await this.directory.renameCategory(key, body.name) };
  }

  @Get('providers')
  async listProviders() {
    return { providers: await this.directory.list() };
  }

  @Get('providers/:code')
  async getProvider(@Param('code', new ZodValidationPipe(codeParam)) code: string) {
    return { provider: await this.directory.get(code) };
  }

  @Post('providers')
  async createProvider(@Body(new ZodValidationPipe(providerSchema)) body: ProviderBody) {
    return { provider: await this.directory.create(body) };
  }

  @Put('providers/:code')
  async saveProvider(@Param('code', new ZodValidationPipe(codeParam)) code: string, @Body(new ZodValidationPipe(providerSchema)) body: ProviderBody) {
    return { provider: await this.directory.update(code, body) };
  }

  @Delete('providers/:code')
  @HttpCode(204)
  async deleteProvider(@Param('code', new ZodValidationPipe(codeParam)) code: string) {
    await this.directory.remove(code);
  }

  // ---- registry call requests
  @Get('callbacks')
  async callbacks() {
    return { requests: await this.registry.list() };
  }

  @Patch('callbacks/:id')
  @HttpCode(204)
  async handled(@Param('id', uuid) id: string, @Body(new ZodValidationPipe(handledSchema)) body: { handled: boolean }) {
    await this.registry.setHandled(id, body.handled);
  }

  // ---- parent group requests
  @Get('group-requests')
  async listGroupRequests() {
    return { requests: await this.groupRequests.list() };
  }

  @Patch('group-requests/:id')
  @HttpCode(204)
  async groupHandled(@Param('id', uuid) id: string, @Body(new ZodValidationPipe(handledSchema)) body: { handled: boolean }) {
    await this.groupRequests.setHandled(id, body.handled);
  }
}
