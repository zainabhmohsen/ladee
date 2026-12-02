import { Controller, Get, Query } from '@nestjs/common';
import { GetSiteChromeUseCase } from '../../application/use-cases/site/get-site-chrome.use-case';
import { LocaleQuery, localeQuery } from '../validation/schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('site')
export class SiteController {
  constructor(private readonly chrome: GetSiteChromeUseCase) {}

  /** Header and footer links and the site's short texts, in one language. */
  @Get()
  get(@Query(new ZodValidationPipe(localeQuery)) query: LocaleQuery) {
    return this.chrome.execute(query.locale);
  }
}
