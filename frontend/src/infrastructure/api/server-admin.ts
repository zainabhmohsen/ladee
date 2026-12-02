import "server-only";
import { cookies } from "next/headers";
import type { AdminDraft, AdminPage, AdminPageSummary, AdminSiteContent, AdminUser } from "@/domain/entities/admin";

const API_URL = process.env.API_URL ?? "http://localhost:8121";
export const ADMIN_COOKIE = "ladee_admin";

/** Reads from the admin API on the server, as the signed-in admin (their cookie is passed on). Never cached. */
async function get<T>(path: string): Promise<T | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const res = await fetch(`${API_URL}/api/admin${path}`, { headers: { cookie: `${ADMIN_COOKIE}=${token}` }, cache: "no-store" });
  if (res.status === 401 || res.status === 404) return null;
  if (!res.ok) throw new Error(`API /admin${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export const serverAdmin = {
  me: async () => (await get<{ admin: AdminUser }>("/auth/me"))?.admin ?? null,
  page: async (slug: string) => (await get<{ page: AdminPage }>(`/pages/${encodeURIComponent(slug)}`))?.page ?? null,
  pages: async () => (await get<{ pages: AdminPageSummary[] }>("/pages"))?.pages ?? [],
  siteContent: () => get<AdminSiteContent>("/site"),
  drafts: async () => (await get<{ drafts: AdminDraft[] }>("/drafts"))?.drafts ?? [],
};
