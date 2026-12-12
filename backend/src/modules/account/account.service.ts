import { Types } from 'mongoose';
import { forgetUser } from '../../middleware/auth.ts';
import { Chat } from '../../models/chat.ts';
import { Chunk } from '../../models/chunk.ts';
import { DocumentModel } from '../../models/document.ts';
import { Message } from '../../models/message.ts';
import { User } from '../../models/user.ts';
import { invalidateCorpus } from '../../rag/corpus.ts';

export async function storageUsage(userId: Types.ObjectId) {
  const [row] = await DocumentModel.aggregate<{ bytes: number; count: number }>([
    { $match: { userId } },
    { $group: { _id: null, bytes: { $sum: '$fileSize' }, count: { $sum: 1 } } },
  ]);
  return { bytes: row?.bytes ?? 0, count: row?.count ?? 0 };
}

/** Removes an account and everything it owns. */
export async function deleteUserData(userId: Types.ObjectId) {
  const chatIds = await Chat.find({ userId }).distinct('_id');
  await Promise.all([
    Message.deleteMany({ chatId: { $in: chatIds } }),
    Chunk.deleteMany({ userId }),
    DocumentModel.deleteMany({ userId }),
    Chat.deleteMany({ userId }),
  ]);
  await User.deleteOne({ _id: userId });
  invalidateCorpus(String(userId));
  forgetUser(String(userId));
}
