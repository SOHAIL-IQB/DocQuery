import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Chunk } from '../src/models/chunk.ts';
import { Message } from '../src/models/message.ts';
import { addNote, api, ask, signUp, useServer } from './helpers.ts';

useServer();

describe('insights and account', () => {
  it('summarizes usage, latency, cache hits and feedback', async () => {
    const { token } = await signUp();
    await addNote(token, 'Policy', 'Laptops are replaced every three years. Monitors are replaced every five years.');
    await ask(token, { question: 'How often are laptops replaced?' });
    const { events } = await ask(token, { question: 'how often are laptops replaced' });
    await api('PATCH', `/messages/${events.at(-1).message._id}`, { token, json: { feedback: 1 } });

    const { body } = await api('GET', '/insights', { token });
    const data = body.data;
    assert.equal(data.totals.documents, 1);
    assert.equal(data.totals.questions, 2);
    assert.equal(data.activity.length, 14);
    assert.equal(data.activity.at(-1).questions, 2);
    assert.equal(data.performance.cacheHitRate, 0.5);
    assert.equal(data.feedback.up, 1);
    assert.equal(data.topDocuments[0].fileName, 'Policy');
  });

  it('deletes the account and everything it owns', async () => {
    const { token, user } = await signUp();
    await addNote(token, 'Notes', 'Some content that is long enough to be stored as a document.');
    const { events } = await ask(token, { question: 'What is stored?' });
    assert.equal((await api('DELETE', '/account', { token })).status, 200);
    assert.equal((await api('GET', '/account', { token })).status, 401);
    assert.equal(await Chunk.countDocuments({ userId: user._id }), 0);
    assert.equal(await Message.countDocuments({ chatId: events[0].chat._id }), 0);
  });
});

describe('demo workspace', () => {
  it('creates a ready-to-use temporary account with sample documents', async () => {
    const res = await api('POST', '/auth/demo');
    assert.equal(res.status, 201);
    const { token, user } = res.body.data;
    assert.equal(user.isDemo, true);
    const docs = await api('GET', '/documents', { token });
    assert.equal(docs.body.data.length, 2);
    assert.ok(docs.body.data.every((d: any) => d.status === 'Ready' && d.suggestedQuestions.length === 3));
    const { events } = await ask(token, { question: 'What is the monthly internet allowance?' });
    assert.match(events.at(-1).message.content, /45/);
    assert.equal((await api('POST', '/account/password', { token, json: { currentPassword: 'x', newPassword: 'abcdef' } })).status, 403);
  });
});
