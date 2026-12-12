import { model, Schema, type InferSchemaType } from 'mongoose';

export interface Source {
  documentId: string;
  fileName: string;
  chunkText: string;
  chunkIndex: number;
  page?: number;
  score: number;
}

const messageSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    sources: { type: [Schema.Types.Mixed], default: undefined },
    followUps: { type: [String], default: undefined },
    feedback: { type: Number, enum: [-1, 0, 1] },
    metrics: {
      type: new Schema(
        { query: String, model: String, isCached: Boolean, retrievalMs: Number, firstTokenMs: Number, totalMs: Number },
        { _id: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true },
);
messageSchema.index({ chatId: 1, createdAt: 1 });

export type MessageDoc = InferSchemaType<typeof messageSchema>;
export const Message = model('Message', messageSchema);
