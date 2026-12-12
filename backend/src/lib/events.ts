import { EventEmitter } from 'node:events';

export type UserEvent =
  | { type: 'document'; document: Record<string, unknown> }
  | { type: 'document.deleted'; id: string };

const bus = new EventEmitter();
bus.setMaxListeners(0);

export const publish = (userId: string, event: UserEvent) => bus.emit(userId, event);

export function subscribe(userId: string, listener: (event: UserEvent) => void) {
  bus.on(userId, listener);
  return () => bus.off(userId, listener);
}
