import { describe, expect, it } from 'vitest';
import { RequestGroupInviteUseCase } from '../../src/application/use-cases/registry/request-group-invite.use-case';
import { GroupRequest } from '../../src/domain/entities/group-request.entity';
import { groupEmail } from '../../src/infrastructure/mail/smtp-join-notifier';
import { CountingIds, FixedClock } from '../fakes';

const base = { name: 'Maya Khoury', contact: '03 123 456', group: 'cdkl5', permission: true, locale: 'en' as const };

describe('GroupRequest', () => {
  const make = (over: Partial<typeof base> = {}) => GroupRequest.create({ ...base, ...over, id: '1', now: new Date('2026-12-08T18:00:00Z') });

  it('accepts a phone number or an email', () => {
    expect(make().contact).toBe('03 123 456');
    expect(make({ contact: ' maya@example.com ' }).contact).toBe('maya@example.com');
  });

  it('refuses a bad contact, an unknown group, a missing name or no agreement', () => {
    expect(() => make({ contact: 'maya@' })).toThrow(/phone number or email/);
    expect(() => make({ contact: '12' })).toThrow(/phone number or email/);
    expect(() => make({ group: 'nope' })).toThrow(/choose a group/);
    expect(() => make({ name: ' ' })).toThrow(/your name/);
    expect(() => make({ permission: false })).toThrow(/agreement/);
  });

  it('names the group in the email and escapes what the family typed', () => {
    const m = groupEmail(make({ name: 'Maya <i>K</i>', locale: 'ar' }));
    expect(m.subject).toBe('New LADEE parent group request: CDKL5 deficiency disorder');
    expect(m.text).toContain('Phone or email: 03 123 456');
    expect(m.text).toContain('Language: Arabic');
    expect(m.html).toContain('Maya &lt;i&gt;K&lt;/i&gt;');
  });
});

describe('RequestGroupInvite', () => {
  it('saves the request and emails it; a failed email still keeps the request', async () => {
    const saved: GroupRequest[] = [];
    const sent: string[] = [];
    const ok = new RequestGroupInviteUseCase({ add: async (r) => void saved.push(r) }, new CountingIds(), new FixedClock(), { newGroupRequest: async (r) => void sent.push(r.group) });
    await expect(ok.execute(base)).resolves.toEqual({ received: true });
    expect(sent).toEqual(['cdkl5']);

    const down = new RequestGroupInviteUseCase({ add: async (r) => void saved.push(r) }, new CountingIds(), new FixedClock(), { newGroupRequest: async () => { throw new Error('mail down'); } });
    await expect(down.execute(base)).resolves.toEqual({ received: true });
    expect(saved).toHaveLength(2);
  });
});
