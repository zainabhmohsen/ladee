import { Controller, Get, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SearchSiteUseCase } from '../../application/use-cases/search/search-site.use-case';
import { SearchQuery, searchQuery } from '../validation/schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('search')
export class SearchController {
  constructor(private readonly search: SearchSiteUseCase) {}

  // The search box asks as the reader types.
  @Throttle({ default: { ttl: 60_000, limit: 240 } })
  @Get()
  async find(@Query(new ZodValidationPipe(searchQuery)) query: SearchQuery) {
    return { hits: await this.search.execute(query.q, query.locale) };
  }
}
