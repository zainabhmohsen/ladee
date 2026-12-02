/** Someone who may change the site's content. Accounts are made from the command line only. */
export interface Admin {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  lastLoginAt: Date | null;
}
