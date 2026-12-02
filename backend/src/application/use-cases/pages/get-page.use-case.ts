import { Page } from '../../../domain/entities/page.entity';
import { NotFoundError, ValidationError } from '../../../domain/errors/domain.errors';
import { PageRepository } from '../../../domain/repositories/page.repository';
import { Locale } from '../../../domain/shared/locale';
import { PageView, toPageView } from '../../dto/page.dto';

export class GetPageUseCase {
  constructor(private readonly pages: PageRepository) {}

  async execute(slug: string, locale: Locale): Promise<PageView> {
    let checked: string;
    try {
      checked = Page.checkSlug(slug);
    } catch (e) {
      if (e instanceof ValidationError) throw new NotFoundError('Page not found');
      throw e;
    }
    const page = await this.pages.findBySlug(checked);
    const view = page?.published ? toPageView(page, locale) : null;
    if (!view) throw new NotFoundError('Page not found');
    return view;
  }
}
