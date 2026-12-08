import type { Locale } from "../locale";

export type Localized = Record<Locale, string>;

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export interface AdminPageSummary {
  slug: string;
  path: string;
  layout: "site" | "printable";
  published: boolean;
  updatedAt: string;
  titles: Partial<Localized>;
}

export interface AdminPage {
  slug: string;
  path: string;
  layout: "site" | "printable";
  styleProfile: string;
  mainClass: string;
  published: boolean;
  updatedAt: string;
  translations: Partial<Record<Locale, { title: string; html: string; updatedAt: string }>>;
}

/** A change made in the website editor that is not live yet. */
export type AdminDraft =
  | { key: string; kind: "page"; name: string; value: Partial<Record<Locale, { title: string; html: string }>>; updatedAt: string }
  | { key: string; kind: "nav"; name: string; value: { label: Localized }; updatedAt: string }
  | { key: string; kind: "text"; name: string; value: Localized; updatedAt: string };

export interface PublishResult {
  published: number;
  failed: { key: string; message: string }[];
}

export interface AdminNavLink {
  id: string;
  area: "header" | "footer";
  href: string;
  style: "plain" | "join" | "donate";
  label: Localized;
}

export interface AdminText extends Localized {
  key: string;
}

export interface AdminSiteContent {
  links: AdminNavLink[];
  texts: AdminText[];
  callbacksOpen: boolean;
}

export interface AdminProvider {
  code: string;
  name: string;
  sortName: string;
  aliases: string[];
  categories: string[];
  governorates: string[];
  /** Services in English; Arabic and French below (empty: the site shows the English). */
  serviceTexts: string[];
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

export type ProviderInput = Omit<AdminProvider, "code">;

export interface DirectoryLists {
  categories: { key: string; name: Localized }[];
  governorates: { key: string; name: Localized }[];
}

export interface CallbackRequestRow {
  id: string;
  patientName: string;
  condition: string;
  contactName: string;
  phone: string;
  locale: Locale;
  createdAt: string;
  handledAt: string | null;
}

export interface GroupRequestRow {
  id: string;
  name: string;
  contact: string;
  groupKey: string;
  groupName: string;
  locale: Locale;
  createdAt: string;
  handledAt: string | null;
}

export interface AdminOverview {
  pages: number;
  hiddenPages: number;
  providers: number;
  hiddenProviders: number;
  texts: number;
  callbacksOpen: boolean;
  openRequests: number;
  openGroupRequests: number;
  recentPages: AdminPageSummary[];
}

export function emptyProvider(): ProviderInput {
  return {
    name: "", sortName: "", aliases: [], categories: [], governorates: [], serviceTexts: [], serviceTextsAr: [], serviceTextsFr: [], locations: [], searchLocations: [],
    regions: [], phones: [], phoneNotes: [], emails: [], websites: [], notes: { en: [], ar: [], fr: [] },
    websiteOnly: false, officialListing: false, published: true,
  };
}
