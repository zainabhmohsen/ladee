import type {
  AdminDraft, AdminNavLink, AdminOverview, AdminPage, AdminPageSummary, AdminProvider, AdminSiteContent, AdminText, AdminUser,
  CallbackRequestRow, DirectoryLists, GroupRequestRow, Localized, ProviderInput, PublishResult,
} from "../entities/admin";
import type { Locale } from "../locale";

/** What the dashboard can read and change. */
export interface AdminRepository {
  login(email: string, password: string): Promise<AdminUser>;
  logout(): Promise<void>;
  me(): Promise<AdminUser>;
  overview(): Promise<AdminOverview>;

  pages(): Promise<AdminPageSummary[]>;
  page(slug: string): Promise<AdminPage>;
  savePage(slug: string, locale: Locale, input: { title: string; html: string }): Promise<AdminPage>;
  setPagePublished(slug: string, published: boolean): Promise<AdminPage>;

  siteContent(): Promise<AdminSiteContent>;
  saveNavLink(id: string, input: { label: Localized; href: string }): Promise<AdminNavLink>;
  saveText(key: string, text: Localized): Promise<AdminText>;
  setCallbacksOpen(open: boolean): Promise<void>;

  directoryLists(): Promise<DirectoryLists>;
  renameCategory(key: string, name: Localized): Promise<void>;
  providers(): Promise<AdminProvider[]>;
  provider(code: string): Promise<AdminProvider>;
  createProvider(input: ProviderInput): Promise<AdminProvider>;
  saveProvider(code: string, input: ProviderInput): Promise<AdminProvider>;
  deleteProvider(code: string): Promise<void>;

  callbackRequests(): Promise<CallbackRequestRow[]>;
  setCallbackHandled(id: string, handled: boolean): Promise<void>;
  groupRequests(): Promise<GroupRequestRow[]>;
  setGroupRequestHandled(id: string, handled: boolean): Promise<void>;

  /** The website editor's unpublished changes, and making them live. */
  drafts(): Promise<AdminDraft[]>;
  draftPage(slug: string, value: Partial<Record<Locale, { title: string; html: string }>>): Promise<void>;
  draftNavLink(id: string, label: Localized): Promise<void>;
  draftText(key: string, text: Localized): Promise<void>;
  discardDrafts(): Promise<void>;
  publishDrafts(): Promise<PublishResult>;

  /** Makes saved changes show on the public site straight away. */
  publish(): Promise<void>;
}
