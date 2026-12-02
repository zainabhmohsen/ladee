import { CallbackRequest } from '../../../domain/entities/callback-request.entity';
import { UnavailableError } from '../../../domain/errors/domain.errors';
import { CallbackRequestRepository } from '../../../domain/repositories/callback-request.repository';
import { SETTINGS, SiteRepository } from '../../../domain/repositories/site.repository';
import { Locale } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { IdGenerator } from '../../ports/id-generator.port';

export interface CallbackInput {
  patientName: string;
  condition: string;
  contactName?: string;
  phone: string;
  permission: boolean;
  locale: Locale;
}

/** A family joins: they leave the patient's name, the condition and a phone number for the coordinator. Only once requests are switched on. */
export class RequestCallbackUseCase {
  constructor(
    private readonly site: SiteRepository,
    private readonly requests: CallbackRequestRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CallbackInput): Promise<{ received: true }> {
    if (!(await this.site.flag(SETTINGS.callbacksOpen))) throw new UnavailableError('Call requests are not open yet');
    await this.requests.add(CallbackRequest.create({ ...input, id: this.ids.next(), now: this.clock.now() }));
    return { received: true };
  }
}
