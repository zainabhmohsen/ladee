import { NavStyle } from '../../domain/repositories/site.repository';

export interface NavLinkView {
  href: string;
  label: string;
  style: NavStyle;
}

export interface SiteChromeView {
  header: NavLinkView[];
  footer: NavLinkView[];
  /** Short texts for the site's own parts, by key (e.g. "search.title"). */
  text: Record<string, string>;
  callbacksOpen: boolean;
}
