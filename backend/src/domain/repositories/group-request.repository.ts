import { GroupRequest } from '../entities/group-request.entity';

export const GROUP_REQUEST_REPOSITORY = Symbol('GroupRequestRepository');

export interface GroupRequestRow {
  id: string;
  name: string;
  contact: string;
  groupKey: string;
  locale: string;
  createdAt: Date;
  handledAt: Date | null;
}

export interface GroupRequestRepository {
  add(request: GroupRequest): Promise<void>;
  /** Newest first. */
  list(limit: number): Promise<GroupRequestRow[]>;
  setHandled(id: string, at: Date | null): Promise<boolean>;
  countOpen(): Promise<number>;
}
