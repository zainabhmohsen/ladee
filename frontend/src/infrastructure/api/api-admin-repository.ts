import type { AdminRepository } from "@/domain/repositories/admin-repository";
import type {
  AdminDraft, AdminNavLink, AdminOverview, AdminPage, AdminPageSummary, AdminProvider, AdminSiteContent, AdminText, AdminUser,
  CallbackRequestRow, DirectoryLists, GroupRequestRow, PublishResult,
} from "@/domain/entities/admin";

export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function call<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new AdminApiError(0, "No connection. Check the internet and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as { message?: unknown; fields?: { field: string; message: string }[] } | null;
  if (!res.ok) {
    const fields = data?.fields ?? [];
    const message = fields.length ? fields.map((f) => `${f.field}: ${f.message}`).join(" · ") : typeof data?.message === "string" ? data.message : `Request failed (${res.status})`;
    throw new AdminApiError(res.status, message, fields);
  }
  return data as T;
}

const api = (path: string) => `/api/admin${path}`;

export class ApiAdminRepository implements AdminRepository {
  login = async (email: string, password: string) => (await call<{ admin: AdminUser }>("POST", api("/auth/login"), { email, password })).admin;
  logout = () => call<void>("POST", api("/auth/logout"));
  me = async () => (await call<{ admin: AdminUser }>("GET", api("/auth/me"))).admin;
  overview = () => call<AdminOverview>("GET", api("/overview"));

  pages = async () => (await call<{ pages: AdminPageSummary[] }>("GET", api("/pages"))).pages;
  page = async (slug: string) => (await call<{ page: AdminPage }>("GET", api(`/pages/${slug}`))).page;
  savePage = async (slug: string, locale: string, input: { title: string; html: string }) =>
    (await call<{ page: AdminPage }>("PUT", api(`/pages/${slug}/translations/${locale}`), input)).page;
  setPagePublished = async (slug: string, published: boolean) => (await call<{ page: AdminPage }>("PATCH", api(`/pages/${slug}/published`), { published })).page;

  siteContent = () => call<AdminSiteContent>("GET", api("/site"));
  saveNavLink = async (id: string, input: { label: AdminNavLink["label"]; href: string }) => (await call<{ link: AdminNavLink }>("PUT", api(`/nav-links/${id}`), input)).link;
  saveText = async (key: string, text: { en: string; ar: string; fr: string }) => (await call<{ text: AdminText }>("PUT", api(`/texts/${encodeURIComponent(key)}`), text)).text;
  setCallbacksOpen = async (open: boolean) => void (await call("PUT", api("/settings/callbacks-open"), { open }));

  directoryLists = () => call<DirectoryLists>("GET", api("/directory/lists"));
  renameCategory = async (key: string, name: { en: string; ar: string; fr: string }) => void (await call("PUT", api(`/directory/categories/${key}`), { name }));
  providers = async () => (await call<{ providers: AdminProvider[] }>("GET", api("/providers"))).providers;
  provider = async (code: string) => (await call<{ provider: AdminProvider }>("GET", api(`/providers/${code}`))).provider;
  createProvider = async (input: Omit<AdminProvider, "code">) => (await call<{ provider: AdminProvider }>("POST", api("/providers"), input)).provider;
  saveProvider = async (code: string, input: Omit<AdminProvider, "code">) => (await call<{ provider: AdminProvider }>("PUT", api(`/providers/${code}`), input)).provider;
  deleteProvider = (code: string) => call<void>("DELETE", api(`/providers/${code}`));

  callbackRequests = async () => (await call<{ requests: CallbackRequestRow[] }>("GET", api("/callbacks"))).requests;
  setCallbackHandled = (id: string, handled: boolean) => call<void>("PATCH", api(`/callbacks/${id}`), { handled });
  groupRequests = async () => (await call<{ requests: GroupRequestRow[] }>("GET", api("/group-requests"))).requests;
  setGroupRequestHandled = (id: string, handled: boolean) => call<void>("PATCH", api(`/group-requests/${id}`), { handled });

  drafts = async () => (await call<{ drafts: AdminDraft[] }>("GET", api("/drafts"))).drafts;
  draftPage = async (slug: string, value: Partial<Record<string, { title: string; html: string }>>) => void (await call("PUT", api(`/drafts/pages/${slug}`), value));
  draftNavLink = async (id: string, label: { en: string; ar: string; fr: string }) => void (await call("PUT", api(`/drafts/nav-links/${id}`), { label }));
  draftText = async (key: string, text: { en: string; ar: string; fr: string }) => void (await call("PUT", api(`/drafts/texts/${encodeURIComponent(key)}`), text));
  discardDrafts = () => call<void>("DELETE", api("/drafts"));
  publishDrafts = () => call<PublishResult>("POST", api("/drafts/publish"));

  publish = () => call<void>("POST", "/admin/publish");
}
