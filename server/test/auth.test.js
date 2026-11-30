/**
 * Auth round-trip: an account created through /auth/register must be able to
 * sign in afterwards, with the same email in any casing and with the exact
 * password that was typed.
 *
 * Runs against a throwaway SQLite file so it never touches the demo database.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fixflow-auth-'));
process.env.DB_FILE = path.join(tmpDir, 'auth-test.db');
process.env.UPLOAD_DIR = path.join(tmpDir, 'uploads');
process.env.JWT_SECRET = 'auth-test-secret';
process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/index.js');

let server;
let base;

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Windows can still hold the SQLite handle; the temp folder is disposable.
  }
});

const call = async (path, { method = 'GET', body, token } = {}) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};

const uniq = () => `user.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@example.com`;

test('an account created at signup can sign in afterwards', async () => {
  const email = uniq();
  const password = 'Password123';

  const created = await call('/auth/register', {
    method: 'POST',
    body: { name: 'New Reporter', email, password, role: 'REQUESTER' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.user.email, email);
  assert.ok(created.body.data.token);

  // The sign-out / sign-in cycle a returning user goes through.
  const signedIn = await call('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(signedIn.status, 200);
  assert.equal(signedIn.body.data.user.email, email);

  const me = await call('/auth/me', { token: signedIn.body.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, email);
});

test('the email is stored once, lowercased, and matches any casing at login', async () => {
  const raw = uniq();
  const email = raw.toUpperCase();
  const password = 'Password123';

  const created = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Case Tester', email, password },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.user.email, raw.toLowerCase());

  for (const variant of [raw, raw.toUpperCase(), `  ${raw}  `]) {
    const signedIn = await call('/auth/login', { method: 'POST', body: { email: variant, password } });
    assert.equal(signedIn.status, 200, `login should accept ${JSON.stringify(variant)}`);
  }
});

test('a technician account created at signup can sign in afterwards', async () => {
  const email = uniq();
  const password = 'Password123';

  const created = await call('/auth/register', {
    method: 'POST',
    body: {
      name: 'New Technician',
      email,
      password,
      role: 'TECHNICIAN',
      zone: 'North Zone',
      skills: ['plumbing', 'hvac'],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.user.role, 'TECHNICIAN');
  assert.deepEqual(created.body.data.user.skills, ['plumbing', 'hvac']);

  const signedIn = await call('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(signedIn.status, 200);
});

test('a wrong password and an unknown email are both rejected with 401', async () => {
  const email = uniq();
  await call('/auth/register', {
    method: 'POST',
    body: { name: 'Wrong Pass', email, password: 'Password123' },
  });

  const wrongPassword = await call('/auth/login', { method: 'POST', body: { email, password: 'Password124' } });
  assert.equal(wrongPassword.status, 401);

  const unknown = await call('/auth/login', { method: 'POST', body: { email: uniq(), password: 'Password123' } });
  assert.equal(unknown.status, 401);
});

test('signing up twice with the same address is a 409, never a second account', async () => {
  const email = uniq();
  const body = { name: 'Two Times', email, password: 'Password123' };

  assert.equal((await call('/auth/register', { method: 'POST', body })).status, 201);
  const again = await call('/auth/register', { method: 'POST', body });
  assert.equal(again.status, 409);
  assert.match(again.body.error, /already registered/i);
});

test('signup never creates an admin, whatever the client sends', async () => {
  const email = uniq();
  const attempt = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Sneaky Admin', email, password: 'Password123', role: 'ADMIN' },
  });
  assert.equal(attempt.status, 400);
});
