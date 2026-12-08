import { GroupRequest } from '../entities/group-request.entity';

export const GROUP_REQUEST_REPOSITORY = Symbol('GroupRequestRepository');

export interface GroupRequestRepository {
  add(request: GroupRequest): Promise<void>;
}
