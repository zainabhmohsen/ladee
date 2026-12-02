export interface NamedKey {
  key: string;
  name: string;
}

export interface Provider {
  code: string;
  name: string;
  sortName: string;
  aliases: string[];
  categories: string[];
  governorates: string[];
  serviceTexts: string[];
  locations: string[];
  searchLocations: string[];
  regions: string[];
  phones: string[];
  phoneNotes: string[];
  emails: string[];
  websites: string[];
  notes: string[];
  websiteOnly: boolean;
  officialListing: boolean;
}

/** Providers are already in the directory's order. */
export interface Directory {
  categories: NamedKey[];
  governorates: NamedKey[];
  providers: Provider[];
}
