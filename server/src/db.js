import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';
import { config } from './config.js';

/**
 * FixFlow data layer — PostgreSQL through Prisma 7 (driver adapter, no Rust
 * engines).
 *
 * The API's queries are written in plain SQL, so this module keeps the small
 * `all / get / run / scalar / tx` surface the routes and services already use
 * and runs them through Prisma. Two adjustments are made on the way:
 *
 *   1. SQLite used `?` placeholders; PostgreSQL wants `$1, $2, …`.
 *   2. SQLite returned `{ changes, lastInsertRowid }` from a write; Postgres
 *      returns rows, so writes are re-written to end with `RETURNING id`.
 *
 * The helpers are async, so every caller awaits them.
 */

const connectionString = config.databaseUrl;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Point it at your PostgreSQL database (see .env.example) before starting FixFlow.',
  );
}

const adapter = new PrismaPg({ connectionString });

export const prisma = new PrismaClient({ adapter });

/** `?` → `$1, $2, …` in the order the placeholders appear. */
export function toPgPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

/**
 * Postgres returns BIGINT for `count(*)` and NUMERIC for `avg()`, neither of
 * which survives `JSON.stringify`. Normalise both to plain numbers, and turn
 * the adapter's null-prototype rows into ordinary objects.
 */
function normaliseRow(row) {
  if (row == null) return row;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    if (typeof value === 'bigint') out[key] = Number(value);
    else if (typeof value === 'string' && /^-?\d+$/.test(value) && key.startsWith('count')) out[key] = Number(value);
    else out[key] = value;
  }
  return out;
}

const statementVerb = (sql) => sql.trim().slice(0, 6).toUpperCase();

async function queryRows(client, sql, params) {
  const rows = await client.$queryRawUnsafe(toPgPlaceholders(sql), ...params);
  return Array.isArray(rows) ? rows.map(normaliseRow) : [];
}

const stripTrailing = (sql) => sql.trim().replace(/;\s*$/, '');

/** Write statement helper: returns `{ changes, lastInsertRowid }`. */
async function executeWrite(client, sql, params) {
  const verb = statementVerb(sql);
  const text = stripTrailing(sql);

  if (verb === 'INSERT' || verb === 'UPDATE' || verb === 'DELETE') {
    // `RETURNING *` gives us both the affected row count and, for inserts, the
    // new row (including its id) — the two things SQLite used to report.
    // It is used instead of `RETURNING id` because `categories` is keyed by
    // `key`, not by an integer id.
    const rows = await queryRows(client, `${text} RETURNING *`, params);
    return {
      changes: rows.length,
      lastInsertRowid: verb === 'INSERT' ? Number(rows[0]?.id ?? 0) : 0,
    };
  }

  const changes = await client.$executeRawUnsafe(toPgPlaceholders(text), ...params);
  return { changes: Number(changes), lastInsertRowid: 0 };
}

/** Helpers bound to a client (the pool, or a transaction). */
export const makeRunner = (client) => ({
  all: (sql, params = []) => queryRows(client, sql, params),
  get: async (sql, params = []) => {
    const rows = await queryRows(client, sql, params);
    return rows[0];
  },
  run: (sql, params = []) => executeWrite(client, sql, params),
  scalar: async (sql, params = []) => {
    const rows = await queryRows(client, sql, params);
    if (!rows.length) return null;
    return Object.values(rows[0])[0] ?? null;
  },
});

/** Helpers bound to the connection pool (the default runner). */
export const dbRunner = makeRunner(prisma);
const runner = dbRunner;

/* --------------------------------------------------------------- query API */

/** Every row. */
export const all = (sql, params = []) => runner.all(sql, params);

/** First row, or `undefined`. */
export const get = (sql, params = []) => runner.get(sql, params);

/** First column of the first row, or `null`. */
export const scalar = (sql, params = []) => runner.scalar(sql, params);

/** Write statement → `{ changes, lastInsertRowid }`. */
export const run = (sql, params = []) => runner.run(sql, params);

/**
 * Run `fn` inside a transaction. The callback receives transaction-bound
 * helpers: `await tx(async (t) => { await t.run(...); await t.get(...); })`.
 */
export const tx = (fn) => prisma.$transaction((client) => fn(makeRunner(client)));

/* ------------------------------------------------------------- utilities */

/** Narrow select helper used by list endpoints (never interpolate user input). */
export function placeholders(items) {
  return items.map(() => '?').join(', ');
}

/** Parse a JSON column that may be null / malformed. */
export function parseJson(value, fallback = []) {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export const toBool = (value) => value === 1 || value === true;
export const fromBool = (value) => (value ? 1 : 0);
export const nowIso = () => new Date().toISOString();

/** Close the pool (used by tests and graceful shutdown). */
export const disconnect = () => prisma.$disconnect();
