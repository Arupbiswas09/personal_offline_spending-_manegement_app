/**
 * client.ts — opens the encrypted on-device database (architecture.md §4).
 *
 * SQLCipher is enabled at build time via the expo-sqlite config plugin
 * (`["expo-sqlite", { useSQLCipher: true }]` in app.config.ts). At runtime we
 * unlock it with `PRAGMA key`. The 256-bit key is randomly generated once and
 * stored in the iOS Keychain via expo-secure-store, released only behind Face
 * ID. The key is NEVER hardcoded, logged, or written anywhere else.
 */
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from './migrations/migrations';
import { schema } from './schema';

const KEY_ID = 'arth.db.key.v1';
const DB_NAME = 'arth.db';

export type DB = ExpoSQLiteDatabase<typeof schema>;

let _db: DB | null = null;

const KEY_ACCESS = {
  requireAuthentication: true, // Face ID gate on retrieval
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
} as const;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Retrieve the DB key from the Keychain, generating it on first run. */
async function getOrCreateDbKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_ID, KEY_ACCESS);
  if (existing) return existing;
  const bytes = await Crypto.getRandomBytesAsync(32); // 256-bit CSPRNG
  const key = bytesToHex(bytes);
  await SecureStore.setItemAsync(KEY_ID, key, KEY_ACCESS);
  return key;
}

/**
 * Open (once) and return the Drizzle database. Sets the SQLCipher key, enables
 * foreign keys + WAL, then runs migrations BEFORE any query.
 */
export async function openDb(): Promise<DB> {
  if (_db) return _db;
  const hexKey = await getOrCreateDbKey();
  const sqlite = SQLite.openDatabaseSync(DB_NAME, { enableChangeListener: true });
  sqlite.execSync(`PRAGMA key = "x'${hexKey}'"`); // unlock cipher
  sqlite.execSync('PRAGMA foreign_keys = ON;');
  sqlite.execSync('PRAGMA journal_mode = WAL;');
  const db = drizzle(sqlite, { schema });
  await migrate(db, migrations);
  _db = db;
  return db;
}

/** Get the already-opened DB (throws if openDb() hasn't run yet). */
export function getDb(): DB {
  if (!_db) throw new Error('Database not opened. Call openDb() during app bootstrap first.');
  return _db;
}
