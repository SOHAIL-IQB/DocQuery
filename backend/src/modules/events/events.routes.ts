import { Router } from 'express';
import { subscribe } from '../../lib/events.ts';
import { openSse } from '../../lib/sse.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';

/** Live updates for the signed-in user (document progress), so the UI never polls. */
export const eventRoutes = Router();

eventRoutes.get('/', requireAuth, (req, res) => {
  const sse = openSse(res);
  sse.send({ type: 'ready' });
  const unsubscribe = subscribe(currentUser(req).id, (event) => sse.send(event));
  sse.signal.addEventListener('abort', unsubscribe);
});
