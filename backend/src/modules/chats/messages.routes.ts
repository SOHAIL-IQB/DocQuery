import { Router } from 'express';
import { z } from 'zod';
import { LIMITS } from '../../config/limits.ts';
import { notFound } from '../../lib/errors.ts';
import { logger } from '../../lib/logger.ts';
import { openSse } from '../../lib/sse.ts';
import { objectIdList, parse, parseId } from '../../lib/validate.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';
import { askLimiter } from '../../middleware/rate-limit.ts';
import { Chat } from '../../models/chat.ts';
import { Message } from '../../models/message.ts';
import { answerQuestion } from '../../rag/answer.ts';
import { DEFAULT_TITLE, ownedChat, recentTurns, titleFrom } from './chats.service.ts';

const askSchema = z.object({
  chatId: z.string().optional(),
  question: z.string().trim().min(1, 'Ask a question first.').max(LIMITS.maxQuestionChars, 'Question is too long (max 4000 characters).'),
  documentIds: objectIdList,
});
const feedbackSchema = z.object({ feedback: z.union([z.literal(-1), z.literal(0), z.literal(1)]) });

export const messageRoutes = Router();
messageRoutes.use(requireAuth);

/**
 * Asks a question and streams the answer as Server-Sent Events.
 * Creates the chat on the fly when no chatId is given, saving a round-trip.
 */
messageRoutes.post('/', askLimiter, async (req, res) => {
  const user = currentUser(req);
  const input = parse(askSchema, req.body);
  const chat = input.chatId
    ? await ownedChat(user._id, parseId(input.chatId, 'Chat'))
    : new Chat({ userId: user._id, title: titleFrom(input.question) });

  const history = chat.isNew ? [] : await recentTurns(chat._id);
  if (chat.title === DEFAULT_TITLE) chat.title = titleFrom(input.question);
  chat.updatedAt = new Date();
  await chat.save();
  const question = await Message.create({ chatId: chat._id, role: 'user', content: input.question });

  const sse = openSse(res);
  sse.send({ type: 'chat', chat: chat.toObject(), questionId: question._id });
  try {
    const result = await answerQuestion({
      userId: user.id,
      userName: user.name,
      question: input.question,
      documentIds: input.documentIds,
      history,
      signal: sse.signal,
      emit: (event) => sse.send(event),
    });
    const stopped = sse.signal.aborted;
    const content = result.answer.trim() ? (stopped ? `${result.answer.trim()}\n\n_Response stopped._` : result.answer) : '_Stopped._';
    const saved = await Message.create({
      chatId: chat._id,
      role: 'assistant',
      content,
      sources: result.sources,
      followUps: result.followUps.length ? result.followUps : undefined,
      metrics: result.metrics,
    });
    sse.send({ type: 'done', message: saved.toObject() });
  } catch (err) {
    logger.error({ err, requestId: req.requestId }, 'Answer stream failed');
    const rateLimited = (err as { status?: number }).status === 429;
    sse.send({
      type: 'error',
      message: rateLimited
        ? 'The AI provider is busy right now. Please wait a few seconds and try again.'
        : 'Something went wrong while writing the answer. Please try again.',
    });
  } finally {
    sse.end();
  }
});

messageRoutes.patch('/:id', async (req, res) => {
  const { feedback } = parse(feedbackSchema, req.body);
  const message = await Message.findById(parseId(req.params.id, 'Message'));
  if (!message || message.role !== 'assistant' || !(await Chat.exists({ _id: message.chatId, userId: currentUser(req)._id }))) {
    throw notFound('Message');
  }
  message.feedback = feedback;
  await message.save({ timestamps: false });
  res.json({ data: { _id: message._id, feedback } });
});
