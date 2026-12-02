import type { VisitorRepository } from "@/domain/repositories/visitor-repository";
import { ApiVisitorRepository } from "./api/api-visitor-repository";

/** The one place that picks the browser-side implementation. */
export const visitor: VisitorRepository = new ApiVisitorRepository();
