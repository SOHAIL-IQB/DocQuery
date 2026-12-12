import type { Types } from 'mongoose';

export interface AuthUser {
  _id: Types.ObjectId;
  id: string;
  name: string;
  email: string;
  avatar: string;
  isDemo: boolean;
  createdAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      requestId?: string;
    }
  }
}
