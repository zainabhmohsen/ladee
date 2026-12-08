import { describe, expect, it } from 'vitest';
import { ManageGroupRequestsUseCase } from '../../src/application/use-cases/admin/manage-group-requests.use-case';
import { RequestGroupInviteUseCase } from '../../src/application/use-cases/registry/request-group-invite.use-case';
import { GroupRequest } from '../../src/domain/entities/group-request.entity';
import { GroupRequestRepository, GroupRequestRow } from '../../src/domain/repositories/group-request.repository';
import { Locale } from '../../src/domain/shared/locale';
import { groupEmail } from '../../src/infrastructure/mail/smtp-join-notifier';
import { CountingIds, FixedClock } from '../fakes';

const base: { name: string; contact: string; group: string; permission: boolean; locale: Locale } = { name: 'Maya Khoury', contact: '03 123 456', group: 'cdkl5', permission: true, locale: 'en' };

class InMemoryGroups implements GroupRequestRepository {
  readonly rows: GroupRequestRow[] = [];
  async add(r: GroupRequest) { this.rows.unshift({ id: r.id, name: r.name, contact: r.contact, groupKey: r.group, locale: r.locale, createdAt: r.createdAt, handledAt: null }); }
  async list(limit: number) { return this.rows.slice(0, limit); }
  async setHandled(id: string, at: Date | null) { const r = this.rows.find((x) => x.id === id); if (r) r.handledAt = at; return !!r; }
  async countOpen() { return this.rows.filter((r) => !r.handledAt).length; }
}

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
    const saved = new InMemoryGroups();
    const sent: string[] = [];
    const ok = new RequestGroupInviteUseCase(saved, new CountingIds(), new FixedClock(), { newGroupRequest: async (r) => void sent.push(r.group) });
    await expect(ok.execute(base)).resolves.toEqual({ received: true });
    expect(sent).toEqual(['cdkl5']);

    const down = new RequestGroupInviteUseCase(saved, new CountingIds(), new FixedClock(), { newGroupRequest: async () => { throw new Error('mail down'); } });
    await expect(down.execute(base)).resolves.toEqual({ received: true });
    expect(saved.rows).toHaveLength(2);
  });
});

describe('ManageGroupRequests', () => {
  it('lists requests with the group name, ticks them off and counts the open ones', async () => {
    const saved = new InMemoryGroups();
    await new RequestGroupInviteUseCase(saved, new CountingIds(), new FixedClock(), { newGroupRequest: async () => {} }).execute(base);
    const uc = new ManageGroupRequestsUseCase(saved, new FixedClock());
    const [row] = await uc.list();
    expect(row!.groupName).toBe('CDKL5 deficiency disorder');
    expect(row!.handledAt).toBeNull();
    expect(await uc.countOpen()).toBe(1);
    await uc.setHandled(row!.id, true);
    expect(await uc.countOpen()).toBe(0);
    await expect(uc.setHandled('00000000-0000-4000-8000-999999999999', true)).rejects.toThrow(/not found/);
  });
});
