import { GroupRequest } from '../../domain/entities/group-request.entity';

export const GROUP_NOTIFIER = Symbol('GroupNotifier');

/** Tells LADEE's team that a family asked to join a parent group. It must never throw: the request is already saved. */
export interface GroupNotifier {
  newGroupRequest(request: GroupRequest): Promise<void>;
}
