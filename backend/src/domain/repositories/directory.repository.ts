import { Provider } from '../entities/provider.entity';
import { LocalizedText } from '../shared/locale';

export const DIRECTORY_REPOSITORY = Symbol('DirectoryRepository');

export interface NamedKey {
  key: string;
  name: LocalizedText;
}

export interface DirectoryRepository {
  /** In display order. */
  categories(): Promise<NamedKey[]>;
  governorates(): Promise<NamedKey[]>;
  /** Published providers, optionally only those in one category. */
  providers(categoryKey?: string): Promise<Provider[]>;
  /** Every provider, hidden ones too, for the dashboard. */
  allProviders(): Promise<Provider[]>;
  findProvider(code: string): Promise<Provider | null>;
  /** The next free reference, e.g. "P0552". */
  nextProviderCode(): Promise<string>;
  saveProvider(provider: Provider, now: Date): Promise<void>;
  deleteProvider(code: string): Promise<boolean>;
  saveCategoryName(key: string, name: LocalizedText): Promise<boolean>;
}
