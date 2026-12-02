import type { Locale } from "../locale";

export type PageLayout = "site" | "printable";

export interface Page {
  slug: string;
  /** Site path without the language: "/" or "/treatments". */
  path: string;
  layout: PageLayout;
  styleProfile: string;
  mainClass: string;
  locale: Locale;
  contentLocale: Locale;
  title: string;
  /** The page body; links to other pages have no language ("/treatments"). */
  html: string;
  updatedAt: string;
}

export interface PageSummary {
  slug: string;
  path: string;
  layout: PageLayout;
  updatedAt: string;
}
