/**
 * Local development PostgreSQL.
 *
 *   npm run db:dev
 *
 * Starts a throwaway PostgreSQL 19 cluster on 127.0.0.1:55432 with its data in
 * `.pgdata/` (git-ignored). Nothing needs to be installed: the server binaries
 * ship with the `embedded-postgres` dev dependency.
 *
 * In production (Netlify/Render/Neon/Supabase) you do NOT use this script — set
 * DATABASE_URL to your hosted database and run `npm run db:deploy` instead.
 */
import fs from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const dataDir = path.resolve('.pgdata');
const port = Number(process.env.LOCAL_PG_PORT ?? 55432);

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: true,
});

const firstRun = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));

if (firstRun) {
  console.log(`• Initialising a local PostgreSQL cluster in ${dataDir} …`);
  await pg.initialise();
}

await pg.start();
console.log(`• PostgreSQL listening on postgresql://postgres@127.0.0.1:${port}`);

// The app database is created once; errors mean it already exists.
try {
  await pg.createDatabase('fixflow');
  console.log('• Created database "fixflow"');
} catch {
  console.log('• Database "fixflow" already present');
}

console.log(`
  DATABASE_URL="postgresql://postgres@127.0.0.1:${port}/fixflow?schema=public"

  Next:  npm run db:deploy   # apply migrations
         npm run seed        # demo workspace + accounts
         npm run dev         # API + web
`);

// Keep the process alive so the cluster stays up until Ctrl+C.
process.on('SIGINT', async () => {
  console.log('\n• Shutting the local database down …');
  await pg.stop();
  process.exit(0);
});

await new Promise(() => {});
