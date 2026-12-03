import { CallbackRequest } from '../../domain/entities/callback-request.entity';

export const JOIN_NOTIFIER = Symbol('JoinNotifier');

/** Tells LADEE's team that a family sent the Join form. It must never throw: the request is already saved. */
export interface JoinNotifier {
  newRequest(request: CallbackRequest): Promise<void>;
}
