import type { SearchHit } from "@/domain/entities/search";
import type { Locale } from "@/domain/locale";
import type { VisitorRepository } from "@/domain/repositories/visitor-repository";

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API answered ${status}`);
  }
}

/** Calls this site's /api, which is passed on to the API server. */
export class ApiVisitorRepository implements VisitorRepository {
  async search(query: string, locale: Locale, signal?: AbortSignal): Promise<SearchHit[]> {
    const res = await fetch(`/api/search?locale=${locale}&q=${encodeURIComponent(query)}`, { signal });
    if (!res.ok) throw new ApiError(res.status);
    return ((await res.json()) as { hits: SearchHit[] }).hits;
  }

  async requestCallback(input: { patientName: string; contactName?: string; phone: string; permission: true; locale: Locale }): Promise<void> {
    const res = await fetch("/api/registry/callbacks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new ApiError(res.status);
  }

  async requestGroupInvite(input: { name: string; contact: string; group: string; permission: true; locale: Locale }): Promise<void> {
    const res = await fetch("/api/registry/parent-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new ApiError(res.status);
  }
}
