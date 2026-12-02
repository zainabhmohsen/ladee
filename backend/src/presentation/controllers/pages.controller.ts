import { Controller, Get, Param, Query } from '@nestjs/common';
import { GetPageUseCase } from '../../application/use-cases/pages/get-page.use-case';
import { ListPagesUseCase } from '../../application/use-cases/pages/list-pages.use-case';
import { LocaleQuery, localeQuery } from '../validation/schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('pages')
export class PagesController {
  constructor(
    private readonly getPage: GetPageUseCase,
    private readonly listPages: ListPagesUseCase,
  ) {}

  @Get()
  async list() {
    return { pages: await this.listPages.execute() };
  }

  @Get(':slug')
  async one(@Param('slug') slug: string, @Query(new ZodValidationPipe(localeQuery)) query: LocaleQuery) {
    return { page: await this.getPage.execute(slug, query.locale) };
  }
}
