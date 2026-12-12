import { model, Schema, type InferSchemaType } from 'mongoose';

const chatSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New chat', maxlength: 100 },
    isPinned: { type: Boolean, default: false },
    shareId: { type: String, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);
chatSchema.index({ userId: 1, updatedAt: -1 });

export type ChatDoc = InferSchemaType<typeof chatSchema>;
export const Chat = model('Chat', chatSchema);
