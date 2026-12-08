import { ValidationError } from '../errors/domain.errors';
import { Locale } from '../shared/locale';
import { CONTACT_NAME_MAX } from './callback-request.entity';

/** The parent groups offered on the Family Support page, with the names the team reads in the email. */
export const PARENT_GROUPS: Record<string, string> = {
  scn1a: 'SCN1A-related epilepsy (including Dravet syndrome)',
  cdkl5: 'CDKL5 deficiency disorder',
  lgs: 'Lennox–Gastaut syndrome',
  stxbp1: 'STXBP1-related disorders',
  kcnq2: 'KCNQ2-related epilepsy',
  scn2a: 'SCN2A-related disorders',
  scn8a: 'SCN8A-related disorders',
  other: 'Other DEE / general support',
  unsure: 'Diagnosis unknown or still being evaluated',
};
export const GROUP_CONTACT_MAX = 160;

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A parent or caregiver asking to be invited to one moderated parent group (Family Support page).
 * It holds their name, a phone number or email for the invitation, the one group they chose,
 * and only with their agreement to be contacted.
 */
export class GroupRequest {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly contact: string,
    readonly group: string,
    readonly locale: Locale,
    readonly createdAt: Date,
  ) {}

  get groupName(): string {
    return PARENT_GROUPS[this.group] ?? this.group;
  }

  static create(input: { id: string; name: string; contact: string; group: string; permission: boolean; locale: Locale; now: Date }): GroupRequest {
    const name = tidy(input.name);
    const contact = tidy(input.contact);
    if (name.length < 2) throw new ValidationError('Please write your name');
    if (name.length > CONTACT_NAME_MAX) throw new ValidationError(`The name is longer than ${CONTACT_NAME_MAX} characters`);
    if (!(input.group in PARENT_GROUPS)) throw new ValidationError('Please choose a group');
    if (!input.permission) throw new ValidationError('We can only contact you with your agreement');
    return new GroupRequest(input.id, name, GroupRequest.checkContact(contact), input.group, input.locale, input.now);
  }

  /** An email address, or a phone number with 7 to 15 digits. */
  static checkContact(contact: string): string {
    if (contact.length > GROUP_CONTACT_MAX) throw new ValidationError('The phone or email is too long');
    if (contact.includes('@')) {
      if (!EMAIL.test(contact)) throw new ValidationError('Please write a valid phone number or email');
      return contact;
    }
    const digits = contact.replace(/\D/g, '');
    if (!/^\+?[\d\s().\/-]+$/.test(contact) || digits.length < 7 || digits.length > 15) throw new ValidationError('Please write a valid phone number or email');
    return contact;
  }
}
