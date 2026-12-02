import { PageRepository } from '../../../domain/repositories/page.repository';

export class ListPagesUseCase {
  constructor(private readonly pages: PageRepository) {}

  async execute() {
    return (await this.pages.listPublished()).map((p) => ({ ...p, updatedAt: p.updatedAt.toISOString() }));
  }
}
