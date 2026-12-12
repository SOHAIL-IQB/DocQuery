import { model, Schema } from 'mongoose';

/**
 * A passage of a document with its embedding. New chunks store the 384-d vector as packed
 * Float32 bytes (`vec`, ~1.5 KB); chunks written by v1 keep the legacy `embedding` number array.
 */
const chunkSchema = new Schema({
  documentId: { type: Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, required: true },
  vec: Buffer,
  embedding: { type: [Number], default: undefined },
  chunkIndex: { type: Number, required: true },
  page: Number,
  createdAt: { type: Date, default: Date.now },
});

export const Chunk = model('DocumentChunk', chunkSchema);

export const packVector = (v: Float32Array) => Buffer.from(v.buffer, v.byteOffset, v.byteLength);
export const unpackVector = (b: Buffer) =>
  new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
