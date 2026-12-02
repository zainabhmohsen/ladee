import { compareProviders } from '../../../domain/entities/provider.entity';
import { NotFoundError } from '../../../domain/errors/domain.errors';
import { DirectoryRepository } from '../../../domain/repositories/directory.repository';
import { Locale } from '../../../domain/shared/locale';
import { DirectoryView, toProviderView } from '../../dto/directory.dto';

/**
 * The care directory for one page: "all" gives every category (the /services page),
 * a category key gives only that list (e.g. the equipment page).
 */
export class GetDirectoryUseCase {
  constructor(private readonly directory: DirectoryRepository) {}

  async execute(locale: Locale, mode: string): Promise<DirectoryView> {
    const [categories, governorates] = await Promise.all([this.directory.categories(), this.directory.governorates()]);
    if (mode !== 'all' && !categories.some((c) => c.key === mode)) throw new NotFoundError('No such directory');
    const providers = await this.directory.providers(mode === 'all' ? undefined : mode);
    const name = (n: { en: string; ar: string; fr: string }) => n[locale] || n.en;
    return {
      categories: categories.filter((c) => mode === 'all' || c.key === mode).map((c) => ({ key: c.key, name: name(c.name) })),
      governorates: governorates.map((g) => ({ key: g.key, name: name(g.name) })),
      providers: [...providers].sort(compareProviders).map((p) => toProviderView(p, locale)),
    };
  }
}
