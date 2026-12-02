import "server-only";
import type { ContentRepository } from "@/domain/repositories/content-repository";
import { ApiContentRepository } from "./api/api-content-repository";

/** The one place that picks the server-side implementation. */
export const content: ContentRepository = new ApiContentRepository();
