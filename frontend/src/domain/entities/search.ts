export type SearchHitKind = "guide" | "directory" | "provider";

export interface SearchHit {
  title: string;
  snippet: string;
  /** Site path without the language. */
  href: string;
  kind: SearchHitKind;
}
