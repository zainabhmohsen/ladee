import { NotFoundError } from '../../../domain/errors/domain.errors';
import { CallbackRequestRepository } from '../../../domain/repositories/callback-request.repository';
import { Clock } from '../../ports/clock.port';

/** Call requests from families: see them and tick them off once called. */
export class ManageRegistryUseCase {
  constructor(
    private readonly requests: CallbackRequestRepository,
    private readonly clock: Clock,
  ) {}

  async list() {
    return (await this.requests.list(500)).map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), handledAt: r.handledAt?.toISOString() ?? null }));
  }

  async setHandled(id: string, handled: boolean) {
    if (!(await this.requests.setHandled(id, handled ? this.clock.now() : null))) throw new NotFoundError('Request not found');
  }

  countOpen() {
    return this.requests.countOpen();
  }
}
