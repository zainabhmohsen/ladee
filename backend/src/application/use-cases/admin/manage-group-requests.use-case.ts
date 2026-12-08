import { PARENT_GROUPS } from '../../../domain/entities/group-request.entity';
import { NotFoundError } from '../../../domain/errors/domain.errors';
import { GroupRequestRepository } from '../../../domain/repositories/group-request.repository';
import { Clock } from '../../ports/clock.port';

/** Parent-group invitation requests: see them and tick them off once the family was contacted. */
export class ManageGroupRequestsUseCase {
  constructor(
    private readonly requests: GroupRequestRepository,
    private readonly clock: Clock,
  ) {}

  async list() {
    return (await this.requests.list(500)).map((r) => ({
      ...r,
      groupName: PARENT_GROUPS[r.groupKey] ?? r.groupKey,
      createdAt: r.createdAt.toISOString(),
      handledAt: r.handledAt?.toISOString() ?? null,
    }));
  }

  async setHandled(id: string, handled: boolean) {
    if (!(await this.requests.setHandled(id, handled ? this.clock.now() : null))) throw new NotFoundError('Request not found');
  }

  countOpen() {
    return this.requests.countOpen();
  }
}
