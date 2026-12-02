export const TOKEN_SERVICE = Symbol('TokenService');

/** Issues and checks admin session tokens. `verify` resolves the admin id, or null for a bad or expired token. */
export interface TokenService {
  issue(adminId: string): Promise<string>;
  verify(token: string): Promise<string | null>;
}
