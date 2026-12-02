import { ValidationError } from '../errors/domain.errors';
import { Locale } from '../shared/locale';

export const CONTACT_NAME_MAX = 120;
export const CONDITION_MAX = 200;

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * A family joining through the registry page, asking the study coordinator to call them.
 * It holds the patient's name, the condition or diagnosis in the family's own words, optionally
 * the caller's name, and a phone number, and only with the family's permission to be called.
 */
export class CallbackRequest {
  private constructor(
    readonly id: string,
    readonly patientName: string,
    readonly condition: string,
    readonly contactName: string,
    readonly phone: string,
    readonly locale: Locale,
    readonly createdAt: Date,
  ) {}

  static create(input: {
    id: string;
    patientName: string;
    condition: string;
    contactName?: string;
    phone: string;
    permission: boolean;
    locale: Locale;
    now: Date;
  }): CallbackRequest {
    const patient = tidy(input.patientName);
    const contact = tidy(input.contactName ?? '');
    const condition = tidy(input.condition);
    if (patient.length < 2) throw new ValidationError("Please write the patient's name");
    if (patient.length > CONTACT_NAME_MAX || contact.length > CONTACT_NAME_MAX) throw new ValidationError(`A name is longer than ${CONTACT_NAME_MAX} characters`);
    if (condition.length < 2) throw new ValidationError("Please write the patient's condition");
    if (condition.length > CONDITION_MAX) throw new ValidationError(`The condition is longer than ${CONDITION_MAX} characters`);
    if (!input.permission) throw new ValidationError('The coordinator can only call with your permission');
    return new CallbackRequest(input.id, patient, condition, contact, CallbackRequest.checkPhone(input.phone), input.locale, input.now);
  }

  /** Keeps the number as written (spaces and dashes are fine), but it must hold 7 to 15 digits. */
  static checkPhone(phone: string): string {
    const p = phone.replace(/\s+/g, ' ').trim();
    const digits = p.replace(/\D/g, '');
    if (!/^\+?[\d\s().\/-]+$/.test(p) || digits.length < 7 || digits.length > 15) throw new ValidationError('Please write a valid phone number');
    return p;
  }
}
