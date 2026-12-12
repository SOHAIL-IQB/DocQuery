import bcrypt from 'bcryptjs';
import { model, Schema, type InferSchemaType } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, default: 'User', trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, select: false },
  avatar: { type: String, default: 'avatar1' },
  isDemo: { type: Boolean, default: false },
  expiresAt: { type: Date, index: { sparse: true } },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Schema.Types.ObjectId };
export const User = model('User', userSchema);
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
