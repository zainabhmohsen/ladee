export const ADMIN_COOKIE = 'ladee_admin';

/** What the admin guard attaches to a signed-in request. */
export interface AdminRequest {
  adminId: string;
  cookies: Record<string, string | undefined>;
}
