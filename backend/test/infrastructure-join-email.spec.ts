import { describe, expect, it } from 'vitest';
import { CallbackRequest } from '../src/domain/entities/callback-request.entity';
import { joinEmail } from '../src/infrastructure/mail/smtp-join-notifier';

describe('join request email', () => {
  it('lists the request and escapes what the family typed', () => {
    const r = CallbackRequest.create({ id: '1', patientName: 'Rami <b>Haddad</b>', condition: 'متلازمة درافيه', phone: '03 123 456', permission: true, locale: 'ar', now: new Date('2026-12-03T08:30:00Z') });
    const m = joinEmail(r, 'https://ladee-lb.vercel.app/admin/registry');
    expect(m.subject).toBe('New LADEE join request: Rami <b>Haddad</b>');
    expect(m.text).toContain('Condition: متلازمة درافيه');
    expect(m.text).toContain('Language: Arabic');
    expect(m.html).toContain('Rami &lt;b&gt;Haddad&lt;/b&gt;');
    expect(m.html).not.toContain('<b>Haddad');
  });
});
