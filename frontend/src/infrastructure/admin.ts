import type { AdminRepository } from "@/domain/repositories/admin-repository";
import { ApiAdminRepository } from "./api/api-admin-repository";

/** The one place that picks the dashboard's implementation. */
export const admin: AdminRepository = new ApiAdminRepository();
