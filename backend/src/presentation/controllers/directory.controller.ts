import { Controller, Get, Query } from '@nestjs/common';
import { GetDirectoryUseCase } from '../../application/use-cases/directory/get-directory.use-case';
import { DirectoryQuery, directoryQuery } from '../validation/schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('directory')
export class DirectoryController {
  constructor(private readonly directory: GetDirectoryUseCase) {}

  @Get()
  get(@Query(new ZodValidationPipe(directoryQuery)) query: DirectoryQuery) {
    return this.directory.execute(query.locale, query.mode);
  }
}
