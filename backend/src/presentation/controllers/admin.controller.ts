import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ManageDirectoryUseCase } from '../../application/use-cases/admin/manage-directory.use-case';
import { ManagePagesUseCase } from '../../application/use-cases/admin/manage-pages.use-case';
import { ManageRegistryUseCase } from '../../application/use-cases/admin/manage-registry.use-case';
import { ManageSiteUseCase } from '../../application/use-cases/admin/manage-site.use-case';
import { LocalizedText } from '../../domain/shared/locale';
import { AdminGuard } from '../guards/admin.guard';
import {
  callbacksOpenSchema,
  categoryNameSchema,
  codeParam,
  handledSchema,
  keyParam,
  localeParam,
  navLinkSchema,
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
  ) {}

  @Get('overview')
  async overview() {
    const [pages, site, providers, openRequests] = await Promise.all([this.pages.list(), this.site.overview(), this.directory.list(), this.registry.countOpen()]);
    return {
      pages: pages.length,
      hiddenPages: pages.filter((p) => !p.published).length,
      providers: providers.length,
      hiddenProviders: providers.filter((p) => !p.published).length,
      texts: site.texts.length,
      callbacksOpen: site.callbacksOpen,
      openRequests,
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
}
