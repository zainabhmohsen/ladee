import { LocalizedText } from '../shared/locale';

export const SITE_REPOSITORY = Symbol('SiteRepository');

export type NavArea = 'header' | 'footer';
export type NavStyle = 'plain' | 'join' | 'donate';

export interface NavLink {
  id: string;
  area: NavArea;
  href: string;
  style: NavStyle;
  label: LocalizedText;
}

/** Settings the site reads; each has a safe default when missing. */
export const SETTINGS = {
  /** Registry call requests are off until the study coordinator is ready to call families back. */
  callbacksOpen: 'registry.callbacksOpen',
} as const;

export interface SiteRepository {
  /** Header and footer links, in order. */
  navLinks(): Promise<NavLink[]>;
  uiTexts(): Promise<Map<string, LocalizedText>>;
  flag(key: string): Promise<boolean>;
  setFlag(key: string, value: boolean): Promise<void>;
  findNavLink(id: string): Promise<NavLink | null>;
  saveNavLink(link: NavLink): Promise<void>;
  saveUiText(key: string, text: LocalizedText): Promise<void>;
}
