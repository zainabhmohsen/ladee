import type { SearchHit } from "../entities/search";
import type { Locale } from "../locale";

/** Called from the reader's browser. */
export interface VisitorRepository {
  search(query: string, locale: Locale, signal?: AbortSignal): Promise<SearchHit[]>;
  requestCallback(input: { patientName: string; condition: string; contactName?: string; phone: string; permission: true; locale: Locale }): Promise<void>;
}
