import { CallbackRequest } from '../entities/callback-request.entity';

export const CALLBACK_REQUEST_REPOSITORY = Symbol('CallbackRequestRepository');

export interface CallbackRequestRow {
  id: string;
  patientName: string;
  condition: string;
  contactName: string;
  phone: string;
  locale: string;
  createdAt: Date;
  handledAt: Date | null;
}

export interface CallbackRequestRepository {
  add(request: CallbackRequest): Promise<void>;
  /** Newest first. */
  list(limit: number): Promise<CallbackRequestRow[]>;
  setHandled(id: string, at: Date | null): Promise<boolean>;
  countOpen(): Promise<number>;
}
