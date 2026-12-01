/**
 * Auth + portal API tests.
 *
 *   npm test        (needs DATABASE_URL — see .env.example)
 *
 * Runs against the configured PostgreSQL database. Every account it creates
 * uses a unique address and is removed again at the end, so a seeded demo
 * workspace is left untouched.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/index.js');
const { run, disconnect } = await import('../src/db.js');

let server;
let base;
const created = [];

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  for (const email of created) {
    try {
      await run('DELETE FROM users WHERE lower(email) = ?', [email]);
    } catch {
      /* best effort */
    }
  }
  await new Promise((resolve) => server.close(resolve));
  await disconnect();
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

const uniq = () => `test.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@example.com`;

async function makeAccount(extra = {}) {
  const email = uniq();
  const password = 'Password123';
  created.push(email);
  const res = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Portal Tester', email, password, role: 'REQUESTER', ...extra },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { email, password };
}

test('an account created at signup can sign in afterwards', async () => {
  const { email, password } = await makeAccount();

  const signedIn = await call('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(signedIn.status, 200);
  assert.equal(signedIn.body.data.user.email, email);
  assert.equal(signedIn.body.data.portal, 'REQUESTER');

  const me = await call('/auth/me', { token: signedIn.body.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, email);
});

test('the email is stored once, lowercased, and matches any casing at login', async () => {
  const email = uniq();
  const password = 'Password123';
  created.push(email);

  const created201 = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Case Tester', email: email.toUpperCase(), password },
  });
  assert.equal(created201.status, 201);
  assert.equal(created201.body.data.user.email, email.toLowerCase());

  for (const variant of [email, email.toUpperCase(), `  ${email}  `]) {
    const signedIn = await call('/auth/login', { method: 'POST', body: { email: variant, password } });
    assert.equal(signedIn.status, 200, `login should accept ${JSON.stringify(variant)}`);
  }
});

test('a technician account created at signup can sign in afterwards', async () => {
  const email = uniq();
  const password = 'Password123';
  created.push(email);

  const created201 = await call('/auth/register', {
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
  assert.equal(created201.status, 201);
  assert.equal(created201.body.data.user.role, 'TECHNICIAN');
  assert.deepEqual(created201.body.data.user.skills, ['plumbing', 'hvac']);

  const signedIn = await call('/auth/login', {
    method: 'POST',
    body: { email, password, portal: 'TECHNICIAN' },
  });
  assert.equal(signedIn.status, 200);
  assert.equal(signedIn.body.data.portal, 'TECHNICIAN');
});

test('each portal only accepts its own post', async () => {
  const { email, password } = await makeAccount(); // a reporter

  const rightDoor = await call('/auth/login', {
    method: 'POST',
    body: { email, password, portal: 'REQUESTER' },
  });
  assert.equal(rightDoor.status, 200);

  for (const portal of ['TECHNICIAN', 'MANAGER', 'ADMIN']) {
    const wrongDoor = await call('/auth/login', { method: 'POST', body: { email, password, portal } });
    assert.equal(wrongDoor.status, 403, `reporter must not enter the ${portal} portal`);
    assert.equal(wrongDoor.body.details?.portal, 'REQUESTER');
    assert.match(wrongDoor.body.error, /reporter account/i);
  }
});

test('the seeded personas map to their portals', async () => {
  const expected = {
    'admin@fixflow.dev': 'ADMIN',
    'manager@fixflow.dev': 'MANAGER',
    'hannah@fixflow.dev': 'REQUESTER',
  };

  for (const [email, portal] of Object.entries(expected)) {
    const res = await call('/auth/login', {
      method: 'POST',
      body: { email, password: process.env.DEMO_PASSWORD ?? 'FixFlow123!', portal },
    });
    assert.equal(res.status, 200, `${email} should sign in to ${portal}`);
    assert.equal(res.body.data.portal, portal);
  }

  const demos = await call('/auth/demo-accounts');
  assert.equal(demos.status, 200);
  assert.ok(demos.body.data.accounts.every((account) => Boolean(account.portal)));
});

test('a wrong password and an unknown email are both rejected with 401', async () => {
  const { email } = await makeAccount();

  const wrongPassword = await call('/auth/login', {
    method: 'POST',
    body: { email, password: 'Password124' },
  });
  assert.equal(wrongPassword.status, 401);

  const unknown = await call('/auth/login', {
    method: 'POST',
    body: { email: uniq(), password: 'Password123' },
  });
  assert.equal(unknown.status, 401);
});

test('signing up twice with the same address is a 409, never a second account', async () => {
  const { email } = await makeAccount();
  const again = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Two Times', email, password: 'Password123' },
  });
  assert.equal(again.status, 409);
  assert.match(again.body.error, /already registered/i);
});

test('signup never creates an admin, whatever the client sends', async () => {
  const attempt = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Sneaky Admin', email: uniq(), password: 'Password123', role: 'ADMIN' },
  });
  assert.equal(attempt.status, 400);
});

test('the database is PostgreSQL and the schema is applied', async () => {
  const health = await call('/meta/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.data.database, 'postgresql');
  assert.ok(health.body.data.tickets >= 0);
});
