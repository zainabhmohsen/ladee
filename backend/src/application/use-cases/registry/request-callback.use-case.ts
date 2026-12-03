import { CallbackRequest } from '../../../domain/entities/callback-request.entity';
import { UnavailableError } from '../../../domain/errors/domain.errors';
import { CallbackRequestRepository } from '../../../domain/repositories/callback-request.repository';
import { SETTINGS, SiteRepository } from '../../../domain/repositories/site.repository';
import { Locale } from '../../../domain/shared/locale';
import { Clock } from '../../ports/clock.port';
import { IdGenerator } from '../../ports/id-generator.port';
import { JoinNotifier } from '../../ports/join-notifier.port';

export interface CallbackInput {
  patientName: string;
  condition: string;
  contactName?: string;
  phone: string;
  permission: boolean;
  locale: Locale;
}

/**
 * A family joins: they leave the patient's name, the condition and a phone number for the
 * coordinator, who also gets an email. Only once requests are switched on.
 */
export class RequestCallbackUseCase {
  constructor(
    private readonly site: SiteRepository,
    private readonly requests: CallbackRequestRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly notifier: JoinNotifier,
  ) {}

  async execute(input: CallbackInput): Promise<{ received: true }> {
    if (!(await this.site.flag(SETTINGS.callbacksOpen))) throw new UnavailableError('Call requests are not open yet');
    const request = CallbackRequest.create({ ...input, id: this.ids.next(), now: this.clock.now() });
    await this.requests.add(request);
    // Saved first: if the email fails, the request is still in the dashboard.
    await this.notifier.newRequest(request).catch(() => undefined);
    return { received: true };
  }
}
