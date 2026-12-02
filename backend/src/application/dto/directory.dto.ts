import { Provider, servicesFor } from '../../domain/entities/provider.entity';
import { Locale } from '../../domain/shared/locale';

export interface NamedKeyView {
  key: string;
  name: string;
}

/** A provider as one reader sees it: services and notes in their language, everything else as listed. */
export type ProviderView = Omit<Provider, 'id' | 'notes' | 'serviceTextsAr' | 'serviceTextsFr'> & { notes: string[] };

export interface DirectoryView {
  categories: NamedKeyView[];
  governorates: NamedKeyView[];
  providers: ProviderView[];
}

export function toProviderView(p: Provider, locale: Locale): ProviderView {
  const { id: _id, notes, serviceTextsAr: _ar, serviceTextsFr: _fr, ...rest } = p;
  return { ...rest, serviceTexts: servicesFor(p, locale), notes: notes[locale] };
}
