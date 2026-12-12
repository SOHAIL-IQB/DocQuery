import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { api, signUp, useServer } from './helpers.ts';

useServer();

describe('auth', () => {
  it('registers, logs in and returns the profile', async () => {
    const { token, email, user } = await signUp('Ada');
    assert.equal(user.name, 'Ada');
    assert.equal(user.password, undefined);
    const login = await api('POST', '/auth/login', { json: { email: email.toUpperCase(), password: 'secret123' } });
    assert.equal(login.status, 200);
    const me = await api('GET', '/account', { token });
    assert.equal(me.body.data.email, email);
  });

  it('rejects duplicates with 409 and bad input with field details', async () => {
    const { email } = await signUp();
    const dup = await api('POST', '/auth/register', { json: { email, password: 'secret123' } });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'CONFLICT');
    const bad = await api('POST', '/auth/register', { json: { email: 'nope', password: '1' } });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.error.details.email && bad.body.error.details.password);
  });

  it('rejects wrong passwords, missing and invalid tokens', async () => {
    const { email } = await signUp();
    assert.equal((await api('POST', '/auth/login', { json: { email, password: 'wrong-pass' } })).status, 401);
    assert.equal((await api('GET', '/account')).status, 401);
    assert.equal((await api('GET', '/account', { token: 'garbage' })).status, 401);
  });

  it('updates the profile and changes the password', async () => {
    const { token, email } = await signUp();
    const patch = await api('PATCH', '/account', { token, json: { name: 'Grace', avatar: 'avatar3' } });
    assert.equal(patch.body.data.name, 'Grace');
    assert.equal((await api('PATCH', '/account', { token, json: { avatar: 'evil' } })).status, 400);
    assert.equal((await api('POST', '/account/password', { token, json: { currentPassword: 'wrong', newPassword: 'newpass1' } })).status, 400);
    assert.equal((await api('POST', '/account/password', { token, json: { currentPassword: 'secret123', newPassword: 'newpass1' } })).status, 200);
    assert.equal((await api('POST', '/auth/login', { json: { email, password: 'newpass1' } })).status, 200);
  });

  it('returns structured errors for unknown routes', async () => {
    const unknown = await api('GET', '/nope');
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.error.code, 'NOT_FOUND');
  });

  it('reports health', async () => {
    const res = await api('GET', '/health');
    assert.equal(res.body.data.db, 'up');
    assert.ok(res.headers.get('x-request-id'));
  });
});
