import { ValidationError } from '../errors/domain.errors';
import { Locale } from '../shared/locale';

/** A clinic, therapist, school or service listed in the care directory. */
export interface Provider {
  id: string;
  code: string;
  name: string;
  sortName: string;
  aliases: string[];
  /** Category keys, main one first. */
  categories: string[];
  governorates: string[];
  /** What the provider offers, in English (one line each). */
  serviceTexts: string[];
  /** The same lines in Arabic and French; empty when not translated (English is shown then). */
  serviceTextsAr: string[];
  serviceTextsFr: string[];
  locations: string[];
  searchLocations: string[];
  regions: string[];
  phones: string[];
  phoneNotes: string[];
  emails: string[];
  websites: string[];
  notes: Record<Locale, string[]>;
  websiteOnly: boolean;
  officialListing: boolean;
  published: boolean;
}

/** The services lines in the reader's language, English when they are not translated yet. */
export function servicesFor(p: Pick<Provider, 'serviceTexts' | 'serviceTextsAr' | 'serviceTextsFr'>, locale: Locale): string[] {
  const own = locale === 'ar' ? p.serviceTextsAr : locale === 'fr' ? p.serviceTextsFr : p.serviceTexts;
  return own.length ? own : p.serviceTexts;
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** The directory's order: by family name (or name), then name, then place, then code. */
export function compareProviders(a: Provider, b: Provider): number {
  return (
    collator.compare(a.sortName, b.sortName) ||
    collator.compare(a.name, b.name) ||
    collator.compare(a.locations.join(' '), b.locations.join(' ')) ||
    collator.compare(a.code, b.code)
  );
}

export const PROVIDER_NAME_MAX = 300;
const LINE_MAX = 1000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Tidies a list typed in the dashboard: trimmed lines, no blanks, no repeats. */
function lines(values: string[], label: string): string[] {
  const out = [...new Set(values.map((v) => v.replace(/\s+/g, ' ').trim()).filter(Boolean))];
  if (out.some((v) => v.length > LINE_MAX)) throw new ValidationError(`${label}: a line is too long`);
  return out;
}

/**
 * Checks a provider before it is saved: a name, at least one known category, real email
 * addresses and plain web links. `knownCategories`/`knownGovernorates` are the directory's keys.
 */
export function checkProvider(p: Provider, knownCategories: Set<string>, knownGovernorates: Set<string>): Provider {
  const name = p.name.replace(/\s+/g, ' ').trim();
  if (!name) throw new ValidationError('Every provider needs a name');
  if (name.length > PROVIDER_NAME_MAX) throw new ValidationError('The name is too long');
  const categories = lines(p.categories, 'Categories');
  if (!categories.length) throw new ValidationError('Choose at least one directory list');
  if (categories.some((c) => !knownCategories.has(c))) throw new ValidationError('Unknown directory list');
  const governorates = lines(p.governorates, 'Governorates');
  if (governorates.some((g) => !knownGovernorates.has(g))) throw new ValidationError('Unknown governorate');
  const emails = lines(p.emails, 'Emails');
  if (emails.some((e) => !EMAIL.test(e))) throw new ValidationError('An email address is not valid');
  const websites = lines(p.websites, 'Websites');
  for (const w of websites) {
    let ok = false;
    try {
      const u = new URL(w);
      ok = ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
    } catch {
      ok = false;
    }
    if (!ok) throw new ValidationError(`Not a web address: ${w}`);
  }
  return {
    ...p,
    name,
    sortName: p.sortName.replace(/\s+/g, ' ').trim() || name,
    aliases: lines(p.aliases, 'Other names'),
    categories,
    governorates,
    serviceTexts: lines(p.serviceTexts, 'Services'),
    serviceTextsAr: lines(p.serviceTextsAr, 'Services (Arabic)'),
    serviceTextsFr: lines(p.serviceTextsFr, 'Services (French)'),
    locations: lines(p.locations, 'Locations'),
    searchLocations: lines(p.searchLocations, 'Locations'),
    regions: lines(p.regions, 'Regions'),
    phones: lines(p.phones, 'Phones'),
    phoneNotes: lines(p.phoneNotes, 'Phone notes'),
    emails,
    websites,
    notes: { en: lines(p.notes.en, 'Notes'), ar: lines(p.notes.ar, 'Notes'), fr: lines(p.notes.fr, 'Notes') },
  };
}
