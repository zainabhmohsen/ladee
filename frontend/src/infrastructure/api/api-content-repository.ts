import "server-only";
import type { Directory } from "@/domain/entities/directory";
import type { Page, PageSummary } from "@/domain/entities/page";
import type { SiteChrome } from "@/domain/entities/site";
import type { Locale } from "@/domain/locale";
import type { ContentRepository } from "@/domain/repositories/content-repository";

const API_URL = process.env.API_URL ?? "http://localhost:8121";
/**
 * Content is kept for an hour, then rebuilt in the background on the next visit. Saving in the
 * dashboard (POST /admin/publish) drops it straight away, so edits still show at once.
 */
export const REVALIDATE_SECONDS = 3600;

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}/api${path}`, { next: { revalidate: REVALIDATE_SECONDS, tags: ["content"] } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export class ApiContentRepository implements ContentRepository {
  async page(slug: string, locale: Locale): Promise<Page | null> {
    return (await get<{ page: Page }>(`/pages/${encodeURIComponent(slug)}?locale=${locale}`))?.page ?? null;
  }

  async pages(): Promise<PageSummary[]> {
    return (await get<{ pages: PageSummary[] }>("/pages"))?.pages ?? [];
  }

  async chrome(locale: Locale): Promise<SiteChrome> {
    const chrome = await get<SiteChrome>(`/site?locale=${locale}`);
    if (!chrome) throw new Error("API /site is missing");
    return chrome;
  }

  async directory(locale: Locale, mode: string): Promise<Directory | null> {
    return get<Directory>(`/directory?locale=${locale}&mode=${encodeURIComponent(mode)}`);
  }
}
