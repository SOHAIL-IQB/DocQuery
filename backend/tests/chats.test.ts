import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addNote, api, ask, signUp, useServer } from './helpers.ts';

useServer();

const POLICY = 'Remote employees may work abroad for up to 30 days per year. Requests must be filed 21 days in advance. The home office stipend is 1200 dollars.';

describe('asking questions', () => {
  it('streams an answer with sources, creates the chat and saves metrics', async () => {
    const { token } = await signUp();
    const doc = await addNote(token, 'Remote policy', POLICY);
    const { events } = await ask(token, { question: 'How long can I work abroad?' });
    const types = events.map((e) => e.type);
    assert.deepEqual([types[0], types.at(-1)], ['chat', 'done']);
    assert.ok(types.includes('sources') && types.includes('token'));

    const done = events.at(-1);
    assert.equal(done.message.role, 'assistant');
    assert.equal(done.message.sources[0].documentId, doc._id);
    assert.match(done.message.content, /30 days/);
    assert.equal(typeof done.message.metrics.retrievalMs, 'number');

    const chat = await api('GET', `/chats/${events[0].chat._id}`, { token });
    assert.equal(chat.body.data.chat.title, 'How long can I work abroad?');
    assert.equal(chat.body.data.messages.length, 2);
  });

  it('answers repeated questions from the cache', async () => {
    const { token } = await signUp();
    await addNote(token, 'Remote policy', POLICY);
    await ask(token, { question: 'What is the home office stipend?' });
    const second = await ask(token, { question: 'what is the home office stipend' });
    assert.equal(second.events.at(-1).message.metrics.isCached, true);
  });

  it('handles greetings, empty libraries and validation', async () => {
    const { token } = await signUp();
    const hello = await ask(token, { question: 'hello' });
    assert.match(hello.events.at(-1).message.content, /DocQuery/);
    const none = await ask(token, { question: 'What is the refund policy?' });
    assert.match(none.events.at(-1).message.content, /couldn't find/);
    assert.equal((await ask(token, { question: '' })).status, 400);
    assert.equal((await ask(token, { question: 'hi', chatId: 'bad' })).status, 404);
  });

  it('keeps chats private to their owner', async () => {
    const owner = await signUp();
    const other = await signUp();
    const { events } = await ask(owner.token, { question: 'hello' });
    const chatId = events[0].chat._id;
    assert.equal((await api('GET', `/chats/${chatId}`, { token: other.token })).status, 404);
    assert.equal((await ask(other.token, { question: 'hi', chatId })).status, 404);
    const messageId = events.at(-1).message._id;
    assert.equal((await api('PATCH', `/messages/${messageId}`, { token: other.token, json: { feedback: 1 } })).status, 404);
  });
});

describe('chat management', () => {
  it('lists with pinning and cursor pagination', async () => {
    const { token } = await signUp();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await api('POST', '/chats', { token, json: { title: `Chat ${i}` } })).body.data._id);
    await api('PATCH', `/chats/${ids[0]}`, { token, json: { isPinned: true } });

    const first = await api('GET', '/chats?limit=2', { token });
    assert.equal(first.body.data[0].title, 'Chat 0');
    assert.equal(first.body.data[0].isPinned, true);
    assert.equal(first.body.data.length, 3);
    assert.ok(first.body.nextCursor);
    const second = await api('GET', `/chats?limit=2&cursor=${encodeURIComponent(first.body.nextCursor)}`, { token });
    const titles = [...first.body.data, ...second.body.data].map((c: any) => c.title);
    assert.equal(new Set(titles).size, 5);
    assert.equal(second.body.nextCursor, null);
    assert.equal((await api('GET', '/chats?cursor=bogus', { token })).status, 400);
  });

  it('renames, shares, exports, records feedback and deletes', async () => {
    const { token } = await signUp();
    await addNote(token, 'Remote policy', POLICY);
    const { events } = await ask(token, { question: 'How many days in advance must I request?' });
    const chatId = events[0].chat._id;

    assert.equal((await api('PATCH', `/chats/${chatId}`, { token, json: { title: 'Travel rules' } })).body.data.title, 'Travel rules');
    const share = await api('POST', `/chats/${chatId}/share`, { token });
    const shared = await api('GET', `/shared/${share.body.data.shareId}`);
    assert.equal(shared.body.data.chat.title, 'Travel rules');
    assert.equal(shared.body.data.messages.length, 2);
    assert.equal(shared.body.data.chat.userId, undefined);
    // Revoking must take effect at once: no shared or long-lived caching of the public view.
    assert.equal(shared.headers.get('cache-control'), 'private, no-cache');

    const exported = await api('GET', `/chats/${chatId}/export`, { token });
    assert.match(exported.headers.get('content-disposition') ?? '', /Travel-rules\.md/);
    assert.match(exported.body, /^# Travel rules/);

    const feedback = await api('PATCH', `/messages/${events.at(-1).message._id}`, { token, json: { feedback: -1 } });
    assert.equal(feedback.body.data.feedback, -1);

    await api('DELETE', `/chats/${chatId}/share`, { token });
    assert.equal((await api('GET', `/shared/${share.body.data.shareId}`)).status, 404);
    assert.equal((await api('DELETE', `/chats/${chatId}`, { token })).status, 200);
    assert.equal((await api('GET', `/chats/${chatId}`, { token })).status, 404);
  });
});
