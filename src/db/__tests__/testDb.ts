import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { schema } from '../schema';

/**
 * Build an in-memory SQLite DB for Node tests by applying the generated
 * migration SQL. Lets us unit-test real Drizzle queries (balances, analytics,
 * constraints) against actual SQLite — fast, deterministic, no native build.
 */
export function createTestDb() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const migration = readFileSync(join(__dirname, '..', 'migrations', '0000_init.sql'), 'utf8');
  for (const statement of migration.split('--> statement-breakpoint')) {
    const ddl = statement.trim();
    if (ddl.length > 0) sqlite.exec(ddl);
  }
  return drizzle(sqlite, { schema });
}

export type TestDb = ReturnType<typeof createTestDb>;
