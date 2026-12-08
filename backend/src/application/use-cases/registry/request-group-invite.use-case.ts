import { GroupRequest } from '../../../domain/entities/group-request.entity';
import { GroupRequestRepository } from '../../../domain/repositories/group-request.repository';
import { Locale } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { GroupNotifier } from '../../ports/group-notifier.port';
import { IdGenerator } from '../../ports/id-generator.port';

export interface GroupInviteInput {
  name: string;
  contact: string;
  group: string;
  permission: boolean;
  locale: Locale;
}

/** A family asks to be invited to a parent group: the request is saved, then emailed to the team. */
export class RequestGroupInviteUseCase {
  constructor(
    private readonly requests: GroupRequestRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly notifier: GroupNotifier,
  ) {}

  async execute(input: GroupInviteInput): Promise<{ received: true }> {
    const request = GroupRequest.create({ ...input, id: this.ids.next(), now: this.clock.now() });
    await this.requests.add(request);
    // Saved first: if the email fails, the request is still kept.
    await this.notifier.newGroupRequest(request).catch(() => undefined);
    return { received: true };
  }
}
