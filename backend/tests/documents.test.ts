import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { addNote, api, signUp, useServer, waitForDocument } from './helpers.ts';

useServer();

const fixture = (name: string) => readFileSync(join(import.meta.dirname, 'fixtures', name));
const upload = (token: string, name: string, data: Buffer, type = 'application/octet-stream') => {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(data)], { type }), name);
  return api('POST', '/documents', { token, form });
};

describe('documents', () => {
  it('processes a PDF with page numbers, a DOCX and a TXT', async () => {
    const { token } = await signUp();
    const pdf = await upload(token, 'multipage.pdf', fixture('multipage.pdf'), 'application/pdf');
    assert.equal(pdf.status, 202);
    assert.equal(pdf.body.data.status, 'Processing');
    const ready = await waitForDocument(token, pdf.body.data._id);
    assert.equal(ready.status, 'Ready');
    assert.ok(ready.chunkCount > 0 && ready.pageCount > 1);

    for (const name of ['handbook.docx', 'handbook.txt']) {
      const res = await upload(token, name, fixture(name));
      assert.equal((await waitForDocument(token, res.body.data._id)).status, 'Ready', name);
    }
    const list = await api('GET', '/documents', { token });
    assert.equal(list.body.data.length, 3);
  });

  it('keeps UTF-8 file names and rejects unsupported types', async () => {
    const { token } = await signUp();
    const res = await upload(token, 'résumé notes.txt', Buffer.from('Some text about résumés and more words here.'));
    assert.equal(res.body.data.fileName, 'résumé notes.txt');
    const bad = await upload(token, 'photo.png', Buffer.from('png'), 'image/png');
    assert.equal(bad.status, 415);
  });

  it('marks unreadable files as failed with a reason', async () => {
    const { token } = await signUp();
    const res = await upload(token, 'broken.pdf', Buffer.from('not a real pdf'), 'application/pdf');
    const doc = await waitForDocument(token, res.body.data._id);
    assert.equal(doc.status, 'Failed');
    assert.ok(doc.error);
  });

  it('adds notes, renames and deletes, scoped to the owner', async () => {
    const owner = await signUp();
    const other = await signUp();
    const note = await addNote(owner.token, 'Plan', 'The Falcon launch is planned for 3 April 2027 with Priya as owner.');
    assert.equal(note.status, 'Ready');
    assert.equal(note.sourceType, 'note');

    assert.equal((await api('GET', `/documents/${note._id}`, { token: other.token })).status, 404);
    assert.equal((await api('DELETE', `/documents/${note._id}`, { token: other.token })).status, 404);
    assert.equal((await api('GET', '/documents/not-an-id', { token: owner.token })).status, 404);

    const renamed = await api('PATCH', `/documents/${note._id}`, { token: owner.token, json: { fileName: 'Launch plan' } });
    assert.equal(renamed.body.data.fileName, 'Launch plan');
    assert.equal((await api('DELETE', `/documents/${note._id}`, { token: owner.token })).status, 200);
    assert.equal((await api('GET', `/documents/${note._id}`, { token: owner.token })).status, 404);
  });

  it('validates notes and URLs and blocks private network addresses', async () => {
    const { token } = await signUp();
    assert.equal((await api('POST', '/documents/note', { token, json: { title: '', content: 'short' } })).status, 400);
    assert.equal((await api('POST', '/documents/url', { token, json: { url: 'ftp://example.com' } })).status, 400);
    const local = await api('POST', '/documents/url', { token, json: { url: 'http://localhost:5001/api/health' } });
    assert.equal(local.status, 400);
    assert.match(local.body.error.message, /not allowed/);
  });

  it('finds passages with instant search', async () => {
    const { token } = await signUp();
    await addNote(token, 'Policy', 'Employees receive a monthly internet allowance of 45 dollars. Equipment is replaced every three years.');
    const res = await api('GET', '/search?q=internet%20allowance', { token });
    assert.equal(res.status, 200);
    assert.match(res.body.data[0].chunkText, /internet allowance/);
    assert.equal(typeof res.body.tookMs, 'number');
  });
});
