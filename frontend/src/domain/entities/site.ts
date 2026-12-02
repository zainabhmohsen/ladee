export type NavStyle = "plain" | "join" | "donate";

export interface NavLink {
  href: string;
  label: string;
  style: NavStyle;
}

export interface SiteChrome {
  header: NavLink[];
  footer: NavLink[];
  /** The site's short texts by key, already in the reader's language. */
  text: Record<string, string>;
  callbacksOpen: boolean;
}

/** A short text by key; shows the key itself if it is missing, so a gap is easy to spot. */
export function say(chrome: Pick<SiteChrome, "text">, key: string): string {
  return chrome.text[key] ?? key;
}
