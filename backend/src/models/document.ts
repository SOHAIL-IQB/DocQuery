import { model, Schema, type InferSchemaType } from 'mongoose';

export const DOCUMENT_STATUS = ['Processing', 'Ready', 'Failed'] as const;

const documentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true, trim: true, maxlength: 200 },
    fileSize: { type: Number, required: true },
    mimeType: String,
    sourceType: { type: String, enum: ['file', 'url', 'note'], default: 'file' },
    sourceUrl: String,
    status: { type: String, enum: DOCUMENT_STATUS, default: 'Processing' },
    progress: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    characterCount: { type: Number, default: 0 },
    pageCount: Number,
    error: String,
    summary: String,
    topics: { type: [String], default: undefined },
    suggestedQuestions: { type: [String], default: undefined },
  },
  { timestamps: true },
);
documentSchema.index({ userId: 1, createdAt: -1 });

export type DocumentDoc = InferSchemaType<typeof documentSchema>;
export const DocumentModel = model('Document', documentSchema);
