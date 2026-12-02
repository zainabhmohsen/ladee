import { checkProvider, compareProviders, Provider } from '../../../domain/entities/provider.entity';
import { NotFoundError, ValidationError } from '../../../domain/errors/domain.errors';
import { DirectoryRepository } from '../../../domain/repositories/directory.repository';
import { LocalizedText } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { IdGenerator } from '../../ports/id-generator.port';

/** Arabic and French services may be left out (older forms): the saved ones are then kept. */
export type ProviderInput = Omit<Provider, 'id' | 'code' | 'serviceTextsAr' | 'serviceTextsFr'> & Partial<Pick<Provider, 'serviceTextsAr' | 'serviceTextsFr'>>;

/** The care directory in the dashboard: find, add, change, hide or remove providers; rename lists. */
export class ManageDirectoryUseCase {
  constructor(
    private readonly directory: DirectoryRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async lists() {
    const [categories, governorates] = await Promise.all([this.directory.categories(), this.directory.governorates()]);
    return { categories, governorates };
  }

  async list() {
    const rows = [...(await this.directory.allProviders())].sort(compareProviders);
    return rows.map(({ id: _id, ...p }) => p);
  }

  async get(code: string) {
    const p = await this.directory.findProvider(code);
    if (!p) throw new NotFoundError('Provider not found');
    const { id: _id, ...rest } = p;
    return rest;
  }

  async create(input: ProviderInput) {
    const code = await this.directory.nextProviderCode();
    return this.save({ ...input, serviceTextsAr: input.serviceTextsAr ?? [], serviceTextsFr: input.serviceTextsFr ?? [], id: this.ids.next(), code });
  }

  async update(code: string, input: ProviderInput) {
    const existing = await this.directory.findProvider(code);
    if (!existing) throw new NotFoundError('Provider not found');
    return this.save({
      ...input,
      serviceTextsAr: input.serviceTextsAr ?? existing.serviceTextsAr,
      serviceTextsFr: input.serviceTextsFr ?? existing.serviceTextsFr,
      id: existing.id,
      code,
    });
  }

  async remove(code: string) {
    if (!(await this.directory.deleteProvider(code))) throw new NotFoundError('Provider not found');
  }

  async renameCategory(key: string, name: LocalizedText) {
    const clean = { en: name.en.trim(), ar: name.ar.trim(), fr: name.fr.trim() };
    if (!clean.en || !clean.ar || !clean.fr) throw new ValidationError('The name needs all three languages');
    if (!(await this.directory.saveCategoryName(key, clean))) throw new NotFoundError('List not found');
    return { key, name: clean };
  }

  private async save(p: Provider) {
    const { categories, governorates } = await this.lists();
    const checked = checkProvider(p, new Set(categories.map((c) => c.key)), new Set(governorates.map((g) => g.key)));
    await this.directory.saveProvider(checked, this.clock.now());
    const { id: _id, ...rest } = checked;
    return rest;
  }
}
