import { defineConfig } from 'drizzle-kit';

// Drizzle Kit config for on-device expo-sqlite.
// `drizzle-kit generate` diffs src/db/schema.ts and emits versioned SQL
// migrations into src/db/migrations/ (+ a _journal.json). Migrations are
// applied at app start by src/db/client.ts AFTER the SQLCipher key is set.
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'sqlite',
  driver: 'expo',
});
