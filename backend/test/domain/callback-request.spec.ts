import { describe, expect, it } from 'vitest';
import { CallbackRequest } from '../../src/domain/entities/callback-request.entity';
import { ValidationError } from '../../src/domain/errors/domain.errors';

const base = { id: '1', patientName: '  Rami   Haddad ', condition: ' CDKL5   deficiency ', contactName: ' Rana ', phone: '+961 3 123 456', permission: true, locale: 'ar' as const, now: new Date() };

describe('CallbackRequest (Join form)', () => {
  it('keeps tidy names and the number as written', () => {
    const r = CallbackRequest.create(base);
    expect(r.patientName).toBe('Rami Haddad');
    expect(r.contactName).toBe('Rana');
    expect(r.condition).toBe('CDKL5 deficiency');
    expect(r.phone).toBe('+961 3 123 456');
  });

  it("needs the patient's name; the caller's name is optional", () => {
    expect(() => CallbackRequest.create({ ...base, patientName: ' ' })).toThrow(ValidationError);
    expect(CallbackRequest.create({ ...base, contactName: undefined }).contactName).toBe('');
  });

  it('no longer needs a condition (the form stopped asking), but still limits its length', () => {
    expect(CallbackRequest.create({ ...base, condition: undefined }).condition).toBe('');
    expect(CallbackRequest.create({ ...base, condition: ' ' }).condition).toBe('');
    expect(() => CallbackRequest.create({ ...base, condition: 'x'.repeat(201) })).toThrow(ValidationError);
  });

  it('needs permission to call', () => {
    expect(() => CallbackRequest.create({ ...base, permission: false })).toThrow(ValidationError);
  });

  it('refuses numbers that are not numbers', () => {
    for (const phone of ['123', 'call me', '+961 3 123 456 789 012 345', '<b>03123456</b>']) {
      expect(() => CallbackRequest.create({ ...base, phone })).toThrow(ValidationError);
    }
  });
});
