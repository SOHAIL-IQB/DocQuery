import { Router } from 'express';
import { z } from 'zod';
import { badRequest, forbidden } from '../../lib/errors.ts';
import { parse } from '../../lib/validate.ts';
import { currentUser, forgetUser, requireAuth, toAuthUser } from '../../middleware/auth.ts';
import { loginLimiter } from '../../middleware/rate-limit.ts';
import { checkPassword, User } from '../../models/user.ts';
import { deleteUserData } from './account.service.ts';

export const AVATARS = ['avatar1', 'avatar2', 'avatar3', 'avatar4', 'avatar5', 'avatar6', 'avatar7', 'avatar8'] as const;

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty.').max(50).optional(),
  avatar: z.enum(AVATARS).optional(),
});
const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128),
});

export const accountRoutes = Router();
accountRoutes.use(requireAuth);

accountRoutes.get('/', (req, res) => res.json({ data: currentUser(req) }));

accountRoutes.patch('/', async (req, res) => {
  const input = parse(profileSchema, req.body);
  const user = await User.findByIdAndUpdate(currentUser(req)._id, input, { returnDocument: 'after' }).lean();
  forgetUser(currentUser(req).id);
  res.json({ data: toAuthUser(user!) });
});

accountRoutes.post('/password', loginLimiter, async (req, res) => {
  const me = currentUser(req);
  if (me.isDemo) throw forbidden('Demo accounts cannot change their password.');
  const input = parse(passwordSchema, req.body);
  const user = await User.findById(me._id).select('+password');
  if (!user || !(await checkPassword(input.currentPassword, user.password))) throw badRequest('Current password is incorrect.');
  user.password = input.newPassword;
  await user.save();
  res.json({ data: { ok: true } });
});

accountRoutes.delete('/', async (req, res) => {
  await deleteUserData(currentUser(req)._id);
  res.json({ data: { ok: true } });
});
