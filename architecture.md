# architecture.md — Arth Technical Architecture

> **Project:** Arth (working title — final name TBD by Arup) — a single-user, offline-only personal finance tracker for iOS.
> **Status:** v1 engineering blueprint. This document **owns the full data model and engineering detail**. Other docs (product, design) reference the schema and modules defined here.
> **Audience:** the implementing engineer (Arup) and any future contributor.

---

## 1. System Overview — Offline-Only, Local-First

Arth is a **single-user** application. There is exactly one human: Arup. There is **no backend, no server, no account system, no sync service, and no network calls for user data**. Every byte of financial data lives on the device, encrypted at rest. This is a hard architectural constraint, not a default — it shapes every decision below.

### Core principles

1. **Local-first / offline-only.** The on-device SQLite database is the *single source of truth*. There is no remote authority to reconcile against, so there is no "stale data" problem, no optimistic-update rollback, no cache-invalidation layer. The UI is a pure function of the DB.
2. **Money is never a float.** All monetary values are stored and computed as **integer paise** (1 INR = 100 paise). Floating-point arithmetic is banned for money. A single utility (`src/lib/money.ts`) is the only sanctioned way to parse, format, and do arithmetic on money.
3. **Time is unix-ms integers.** All timestamps are stored as `integer` unix-milliseconds. Display and bucketing go through `src/lib/date.ts` so the app is timezone-safe and month keys (`'YYYY-MM'`) are deterministic.
4. **Derived, not duplicated.** Balances, net worth, and analytics are **computed via SQL aggregates** from the immutable transaction ledger — never stored as mutable counters that can drift.
5. **Secure by construction.** The database file is encrypted with SQLCipher. The encryption key is random-generated, stored in the iOS Keychain via `expo-secure-store`, and released only behind Face ID. The key is **never** hardcoded, never logged, never written to MMKV or the DB.
6. **Portable code, iOS-first ship.** We ship iOS first but write platform-portable code (no iOS-only assumptions leaking into `lib/` or `db/`) so an Android port is a build target, not a rewrite.

### High-level data flow

```
┌─────────────────────────────────────────────────────────────┐
│                         UI (React 19.2)                       │
│   Screens / Components (NativeWind v4 + react-native-reusables)│
│        Victory Native XL · Skia · Rive · Lottie · R3F          │
└───────────────▲──────────────────────────────┬───────────────┘
                │ useLiveQuery (auto re-render)  │ mutations (insert/update/delete)
                │                                ▼
┌───────────────┴──────────────────────────────────────────────┐
│            Drizzle ORM  (drizzle-orm 0.45.2)                   │
│  schema.ts · queries.ts (per feature) · lib/* business logic   │
└───────────────▲──────────────────────────────┬───────────────┘
                │ enableChangeListener:true      │ PRAGMA key=<keychain key>
                ▼                                ▼
┌───────────────────────────────────────────────────────────────┐
│   expo-sqlite  (SQLCipher ON)  —  encrypted file on device     │
└───────────────────────────────────────────────────────────────┘

   Ephemeral UI state ─────────► Zustand 5 (filters, modals, drafts)
   Prefs / flags / cached UI ──► react-native-mmkv 4.x  (NOT the DB)
   Encryption key ─────────────► iOS Keychain via expo-secure-store (Face ID gated)
```

---

## 2. Stack — Exact Versions & Rationale

| Concern | Library | Version | Rationale |
|---|---|---|---|
| Framework | Expo | SDK 56 | Managed RN with Continuous Native Generation (CNG); local builds with our own certs. |
| Runtime | React Native | 0.85 | New Architecture default; Fabric renderer. |
| UI lib | React | 19.2 | Concurrent features, Suspense for lazy 3D. |
| Language | TypeScript | strict | Compile-time correctness on money/dates/enums. |
| DB engine | expo-sqlite | SDK 56 bundled | On-device SQLite; SQLCipher support; `enableChangeListener` for live queries. |
| ORM | drizzle-orm | 0.45.2 | Type-safe SQL, `useLiveQuery`, migrations via drizzle-kit. |
| Migrations | drizzle-kit | matched to 0.45.x | Generates SQL migrations from schema diff. |
| KV cache | react-native-mmkv | 4.x | Fast synchronous prefs/flags/cached UI state (never financial data). |
| Charts | Victory Native XL | 41.x | Skia + Reanimated + Gesture Handler; 60fps native charts. |
| Navigation | @react-navigation/native | v7 | Core navigation. |
| Native tabs | react-native-bottom-tabs | latest v7-compatible | Real native `UITabBar` via SwiftUI. |
| Stacks | @react-navigation/native-stack | v7 | Native push/pop, UI-thread transitions. |
| Animation | react-native-reanimated | v4 | Spring motion; worklets moved to `react-native-worklets`. |
| Worklets | react-native-worklets | matched to Reanimated v4 | Babel plugin is `react-native-worklets/plugin`. |
| Gestures | react-native-gesture-handler | v2 | Swipe-to-delete, draggable sheets, swipe tabs. |
| Biometrics | expo-local-authentication | SDK 56 | Face ID / Touch ID for app lock + key release. |
| Secure storage | expo-secure-store | SDK 56 | Keychain-backed storage of the SQLCipher key. |
| PDF | expo-print | SDK 56 | HTML → PDF reports. |
| CSV | papaparse | latest | CSV serialize/parse. |
| XLSX (optional) | SheetJS (xlsx) | 0.18.5 **from CDN only** | See §8 security note — **never** `npm install xlsx`. |
| Share | expo-sharing | SDK 56 | iOS share sheet for exports/backups. |
| Local UI state | zustand | 5 | Ephemeral UI (filters, modals, draft forms). No Redux. |
| Styling | nativewind | v4 | Tailwind compiled at build time. |
| UI primitives | react-native-reusables | copied into `src/ui` | shadcn-for-RN; we own the code. |
| Lists | @shopify/flash-list / legend-list | latest | Virtualized, recycling lists for ledger/analytics. |
| Micro-animation | lottie-react-native | latest | Success ticks, empty states, confetti, loaders. |
| Interactive animation | rive-react-native | latest | State-machine hero balance, Face-ID lock mascot, goal character. |
| 3D scene | @react-three/fiber | latest | GLB rendering for car goal / vault hero. |
| 3D core | three | latest matched | WebGL/Skia GL scene graph. |
| 3D GL | expo-gl | SDK 56 | GL context on device. |
| 3D helpers | @react-three/drei | latest | Loaders, controls, Draco support. |
| 2.5D / effects | @shopify/react-native-skia | latest | Gradients, glassmorphism, progress rings, chart backing. |
| Unit/component test | jest + @testing-library/react-native | latest | TDD; colocated `__tests__`. |
| E2E | Maestro | latest | Black-box flow tests on simulator. |
| Lint/format | ESLint + Prettier | latest | Style + correctness gates. |

### Why New Architecture is mandatory

The New Architecture (Fabric + TurboModules + Hermes V1, JSI-based) is **required**, not optional, because the entire premium-graphics layer depends on it:

- **Reanimated v4** only targets the New Architecture; its worklets run via JSI on the UI thread.
- **Victory Native XL**, **react-native-skia**, **react-three-fiber/expo-gl**, and **Rive** all use JSI/Fabric for synchronous, frame-perfect rendering — the only way to hit our 60fps bar with 3D + Skia + animated charts on screen at once.
- **react-native-bottom-tabs** renders a real SwiftUI `UITabBar`, which requires Fabric host components.

New Arch is enabled in `app.config.ts` (`newArchEnabled: true`) and is the RN 0.85 default; we never disable it.

---

## 3. Database Schema (Drizzle ORM)

This section **owns the full DDL**. All ids are `text` UUIDs (`crypto.randomUUID()` via `lib/id.ts`); all timestamps are `integer` unix-ms; all money columns are `integer` **paise**. Enums are modeled as `text` columns with a runtime CHECK constraint **and** a TypeScript const-union for compile-time safety.

### 3.1 Conventions & helpers

```ts
// src/db/schema.ts
import { sql } from 'drizzle-orm';
import {
  sqliteTable, text, integer, primaryKey, index, uniqueIndex, check,
} from 'drizzle-orm/sqlite-core';

// --- shared column builders ---
const id = () => text('id').primaryKey();                       // uuid
const createdAt = () => integer('created_at').notNull();        // unix-ms
const updatedAt = () => integer('updated_at').notNull();        // unix-ms
const money = (name: string) => integer(name).notNull();        // integer paise
const boolInt = (name: string) =>
  integer(name, { mode: 'boolean' }).notNull().default(false);

// --- compile-time enums (single source of truth, reused in CHECKs) ---
export const ACCOUNT_TYPES   = ['bank', 'cash', 'wallet', 'card', 'investment'] as const;
export const CATEGORY_KINDS  = ['expense', 'income'] as const;
export const TXN_TYPES        = ['income', 'expense', 'transfer'] as const;
export const FREQUENCIES      = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export const GOAL_KINDS       = ['car', 'home', 'travel', 'gadget', 'emergency', 'custom'] as const;
export const GOAL_STATUSES     = ['active', 'achieved', 'paused'] as const;
export const LOAN_METHODS      = ['reducing', 'flat'] as const;
export const LOAN_STATUSES      = ['active', 'closed'] as const;
export const SCHEDULE_STATUSES  = ['due', 'paid', 'prepaid', 'skipped'] as const;
export const CONTRIB_SOURCES    = ['manual', 'auto', 'sweep'] as const;

export type AccountType   = (typeof ACCOUNT_TYPES)[number];
export type CategoryKind  = (typeof CATEGORY_KINDS)[number];
export type TxnType        = (typeof TXN_TYPES)[number];
export type Frequency       = (typeof FREQUENCIES)[number];
export type GoalKind        = (typeof GOAL_KINDS)[number];
// …and so on for the rest.

// helper: build a CHECK clause `col IN ('a','b',...)`
const inList = (col: string, values: readonly string[]) =>
  sql.raw(`${col} IN (${values.map((v) => `'${v}'`).join(', ')})`);
```

### 3.2 accounts

```ts
export const accounts = sqliteTable('accounts', {
  id: id(),
  name: text('name').notNull(),
  type: text('type').notNull(),                 // ACCOUNT_TYPES
  openingBalance: money('opening_balance'),     // integer paise
  currency: text('currency').notNull().default('INR'),
  icon: text('icon'),
  color: text('color'),
  isArchived: boolInt('is_archived'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  typeCheck: check('accounts_type_chk', inList('type', ACCOUNT_TYPES)),
}));
```

### 3.3 categories

```ts
export const categories = sqliteTable('categories', {
  id: id(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),                 // CATEGORY_KINDS
  icon: text('icon'),
  color: text('color'),
  parentId: text('parent_id'),                  // self-FK (sub-categories)
  isPreset: boolInt('is_preset'),
  defaultBudget: integer('default_budget'),     // nullable integer paise; seeds new months
  rolloverEnabled: boolInt('rollover_enabled'),
  sortOrder: integer('sort_order').notNull().default(0),
  isArchived: boolInt('is_archived'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  kindCheck: check('categories_kind_chk', inList('kind', CATEGORY_KINDS)),
  parentFk: index('categories_parent_idx').on(t.parentId),
}));
// parent_id references categories.id (self). Declared in relations / FK pragma.
```

### 3.4 transactions

```ts
export const transactions = sqliteTable('transactions', {
  id: id(),
  type: text('type').notNull(),                 // TXN_TYPES
  amount: money('amount'),                       // integer paise (always positive; sign derives from type)
  accountId: text('account_id').notNull().references(() => accounts.id),
  toAccountId: text('to_account_id').references(() => accounts.id), // transfers only
  categoryId: text('category_id').references(() => categories.id),
  note: text('note'),
  merchant: text('merchant'),
  occurredAt: integer('occurred_at').notNull(), // unix-ms
  recurringId: text('recurring_id').references(() => recurringRules.id),
  receiptUri: text('receipt_uri'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  typeCheck:  check('txn_type_chk', inList('type', TXN_TYPES)),
  occurredIdx: index('txn_occurred_idx').on(t.occurredAt),
  categoryIdx: index('txn_category_idx').on(t.categoryId),
  accountIdx:  index('txn_account_idx').on(t.accountId),
}));
```

> **Income sources** (job salary, freelancing, other) are modeled as **income categories** and/or a **tag** — no separate "source" table. A transfer uses `accountId` (from) + `toAccountId` (to) and has no `categoryId`.

### 3.5 tags + transaction_tags (many-to-many)

```ts
export const tags = sqliteTable('tags', {
  id: id(),
  name: text('name').notNull(),
  color: text('color'),
});

export const transactionTags = sqliteTable('transaction_tags', {
  transactionId: text('transaction_id').notNull().references(() => transactions.id, { onDelete: 'cascade' }),
  tagId: text('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.transactionId, t.tagId] }),
}));
```

### 3.6 recurring_rules

```ts
export const recurringRules = sqliteTable('recurring_rules', {
  id: id(),
  type: text('type').notNull(),                 // TXN_TYPES (income|expense|transfer)
  amount: money('amount'),
  accountId: text('account_id').notNull().references(() => accounts.id),
  categoryId: text('category_id').references(() => categories.id),
  note: text('note'),
  frequency: text('frequency').notNull(),       // FREQUENCIES
  interval: integer('interval').notNull().default(1),   // every N units
  dayOfMonth: integer('day_of_month'),          // 1..31 for monthly/yearly
  weekday: integer('weekday'),                  // 0..6 for weekly
  startDate: integer('start_date').notNull(),
  endDate: integer('end_date'),
  nextRunAt: integer('next_run_at').notNull(),
  lastRunAt: integer('last_run_at'),
  autoPost: boolInt('auto_post'),               // post automatically vs ask to confirm
  remind: boolInt('remind'),                    // local notification
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  typeCheck: check('recurring_type_chk', inList('type', TXN_TYPES)),
  freqCheck: check('recurring_freq_chk', inList('frequency', FREQUENCIES)),
  nextRunIdx: index('recurring_next_run_idx').on(t.nextRunAt),
}));
```

### 3.7 budgets

```ts
export const budgets = sqliteTable('budgets', {
  id: id(),
  categoryId: text('category_id').notNull().references(() => categories.id),
  month: text('month').notNull(),               // 'YYYY-MM'
  limitAmount: money('limit_amount'),           // integer paise
  rolloverIn: money('rollover_in').default(0),  // carried from prior month
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  uniq: uniqueIndex('budgets_cat_month_uq').on(t.categoryId, t.month),
}));
// categories.default_budget seeds limit_amount when a new month's budget row is created.
```

### 3.8 goals + goal_contributions

```ts
export const goals = sqliteTable('goals', {
  id: id(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),                 // GOAL_KINDS
  targetAmount: money('target_amount'),
  targetDate: integer('target_date'),
  monthlyContribution: integer('monthly_contribution'), // suggested, paise
  imageUri: text('image_uri'),
  logoUri: text('logo_uri'),                    // brand logo (e.g. car make)
  modelUri: text('model_uri'),                  // GLB for 3D car/badge
  color: text('color'),
  priority: integer('priority').notNull().default(0),
  status: text('status').notNull().default('active'),   // GOAL_STATUSES
  meta: text('meta', { mode: 'json' }),         // e.g. car: {make,model,price,variant}
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  kindCheck: check('goals_kind_chk', inList('kind', GOAL_KINDS)),
  statusCheck: check('goals_status_chk', inList('status', GOAL_STATUSES)),
}));

export const goalContributions = sqliteTable('goal_contributions', {
  id: id(),
  goalId: text('goal_id').notNull().references(() => goals.id, { onDelete: 'cascade' }),
  amount: money('amount'),
  occurredAt: integer('occurred_at').notNull(),
  source: text('source').notNull().default('manual'),   // CONTRIB_SOURCES
  transactionId: text('transaction_id').references(() => transactions.id),
  createdAt: createdAt(),
}, (t) => ({
  sourceCheck: check('contrib_source_chk', inList('source', CONTRIB_SOURCES)),
  goalIdx: index('contrib_goal_idx').on(t.goalId),
}));
```

### 3.9 loans + loan_schedule

```ts
export const loans = sqliteTable('loans', {
  id: id(),
  name: text('name').notNull(),
  lender: text('lender'),
  principal: money('principal'),
  annualRate: integer('annual_rate').notNull(), // basis points (e.g. 9.5% => 950) to stay integer
  tenureMonths: integer('tenure_months').notNull(),
  method: text('method').notNull(),             // LOAN_METHODS
  startDate: integer('start_date').notNull(),
  emiAmount: money('emi_amount'),               // computed, stored for display
  emiDay: integer('emi_day'),                   // day of month EMI is due
  accountId: text('account_id').references(() => accounts.id),
  status: text('status').notNull().default('active'),   // LOAN_STATUSES
  imageUri: text('image_uri'),
  logoUri: text('logo_uri'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => ({
  methodCheck: check('loans_method_chk', inList('method', LOAN_METHODS)),
  statusCheck: check('loans_status_chk', inList('status', LOAN_STATUSES)),
}));

export const loanSchedule = sqliteTable('loan_schedule', {
  id: id(),
  loanId: text('loan_id').notNull().references(() => loans.id, { onDelete: 'cascade' }),
  installmentNo: integer('installment_no').notNull(),
  dueDate: integer('due_date').notNull(),
  principalPart: money('principal_part'),
  interestPart: money('interest_part'),
  emiAmount: money('emi_amount'),
  outstandingAfter: money('outstanding_after'),
  status: text('status').notNull().default('due'),  // SCHEDULE_STATUSES
  paidAt: integer('paid_at'),
  transactionId: text('transaction_id').references(() => transactions.id),
}, (t) => ({
  statusCheck: check('schedule_status_chk', inList('status', SCHEDULE_STATUSES)),
  loanIdx: index('schedule_loan_idx').on(t.loanId),
}));
```

> **Interest rates** are stored as integer **basis points** (`annual_rate`, e.g. 9.5% → `950`) so that no float ever touches persistent storage. Conversion to a decimal rate happens only inside `amortization.ts` at compute time.

### 3.10 attachments

```ts
export const attachments = sqliteTable('attachments', {
  id: id(),
  transactionId: text('transaction_id').notNull().references(() => transactions.id, { onDelete: 'cascade' }),
  uri: text('uri').notNull(),
  kind: text('kind').notNull(),                 // e.g. 'receipt' | 'image'
  createdAt: createdAt(),
});
```

### 3.11 Indexes summary

Explicitly created (per spec):
- `transactions(occurred_at)`, `transactions(category_id)`, `transactions(account_id)`
- `loan_schedule(loan_id)`
- `goal_contributions(goal_id)`

Plus supporting: `recurring_rules(next_run_at)` (due-instance scan), `budgets(category_id, month)` unique, `categories(parent_id)`.

### 3.12 Derived balances & analytics (no mutable counters)

Balances are **never stored**. They are computed by SQL:

```sql
-- Account balance = opening_balance + (income - expense - transfers out + transfers in)
SELECT
  a.id,
  a.opening_balance
  + COALESCE(SUM(CASE WHEN t.type='income'   AND t.account_id=a.id THEN t.amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN t.type='expense'  AND t.account_id=a.id THEN t.amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN t.type='transfer' AND t.account_id=a.id THEN t.amount ELSE 0 END), 0)  -- out
  + COALESCE(SUM(CASE WHEN t.type='transfer' AND t.to_account_id=a.id THEN t.amount ELSE 0 END), 0) -- in
  AS balance_paise
FROM accounts a
LEFT JOIN transactions t
  ON (t.account_id = a.id OR t.to_account_id = a.id)
WHERE a.is_archived = 0
GROUP BY a.id;
```

Net worth = `SUM(balance_paise)` over all non-archived accounts. All values are integer paise; formatting happens only at the UI edge via `money.toDisplay`.

### 3.13 Migrations approach (drizzle-kit)

- Schema lives in `src/db/schema.ts`. `drizzle.config.ts` points drizzle-kit at it.
- `drizzle-kit generate` diffs the schema and emits versioned SQL into `src/db/migrations/` plus a `_journal.json`.
- At app start, `db/client.ts` runs `migrate(db, migrations)` (Drizzle's bundled migrator) **after** the SQLCipher key is set (see §4) and **before** any query runs.
- Migrations are committed to git from commit #1; we never hand-edit applied migrations.
- A `schema_version` is also written to MMKV / a `meta` row to gate backup-format compatibility (see §9).

### 3.14 Preset-category seed

`src/db/seed.ts` runs once (idempotent: guarded by a `seeded` flag in MMKV + an existence check). Presets are defined in `src/constants/presetCategories.ts`:

```ts
// src/constants/presetCategories.ts
export const PRESET_CATEGORIES = [
  // expense
  { name: 'Grocery',            kind: 'expense', icon: 'cart',     color: '#34d399' },
  { name: 'Food & Dining',      kind: 'expense', icon: 'utensils', color: '#fbbf24' },
  { name: 'Fuel / Petrol',      kind: 'expense', icon: 'fuel',     color: '#f87171' },
  { name: 'AI Tools / Subs',    kind: 'expense', icon: 'sparkles', color: '#a78bfa' },
  { name: 'Salon',              kind: 'expense', icon: 'scissors', color: '#f472b6' },
  { name: 'Rent',               kind: 'expense', icon: 'home',     color: '#60a5fa' },
  { name: 'Utilities',          kind: 'expense', icon: 'bolt',     color: '#22d3ee' },
  { name: 'Shopping',           kind: 'expense', icon: 'bag',      color: '#c084fc' },
  { name: 'Health',             kind: 'expense', icon: 'heart',    color: '#fb7185' },
  { name: 'Travel',             kind: 'expense', icon: 'plane',    color: '#38bdf8' },
  { name: 'EMI',                kind: 'expense', icon: 'bank',     color: '#94a3b8' },
  // income
  { name: 'Salary',             kind: 'income',  icon: 'briefcase', color: '#10b981' },
  { name: 'Freelancing',        kind: 'income',  icon: 'laptop',    color: '#14b8a6' },
  { name: 'Other Income',       kind: 'income',  icon: 'plus',      color: '#2dd4bf' },
] as const;

// src/db/seed.ts
export async function seedPresets(db: DrizzleDB) {
  const now = Date.now();
  await db.insert(categories).values(
    PRESET_CATEGORIES.map((c, i) => ({
      id: makeId(),
      name: c.name, kind: c.kind, icon: c.icon, color: c.color,
      isPreset: true, rolloverEnabled: false, sortOrder: i,
      isArchived: false, createdAt: now, updatedAt: now,
    })),
  ).onConflictDoNothing();
}
```

---

## 4. Encryption Design (SQLCipher)

### Threat model
A lost or stolen iPhone. We protect financial data at rest with full-database encryption plus an app lock. The Keychain (Secure Enclave–backed) holds the key; the OS file system protects the DB file; SQLCipher encrypts the DB content; Face ID gates key release.

### Key lifecycle

1. **First launch / onboarding:** generate a **256-bit random key** with a CSPRNG (`expo-crypto` `getRandomBytesAsync(32)` → hex). This is the SQLCipher key. **It is never hardcoded, never derived from any guessable value, never logged.**
2. **Store** the key in the iOS Keychain via `expo-secure-store` with `requireAuthentication: true` and `keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY` (strict — the key is released only while the device is unlocked, never after first-unlock without re-auth), so it is non-exportable and bound to this device.
3. **On open:** retrieve the key from the Keychain (which triggers **Face ID**), open the DB with `useSQLCipher: true`, then immediately run `PRAGMA key = "x'<hexKey>'"` before any other statement.
4. **On every cold launch and on resume from background** (after a configurable grace, e.g. 60s): re-show the lock screen and require Face ID.

```ts
// src/db/client.ts (essentials)
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from './migrations/migrations';

const KEY_ID = 'arth.db.key.v1';

async function getOrCreateDbKey(): Promise<string> {
  let key = await SecureStore.getItemAsync(KEY_ID, {
    requireAuthentication: true,                                  // <-- Face ID gate
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  if (!key) {
    const bytes = await Crypto.getRandomBytesAsync(32);           // 256-bit, CSPRNG
    key = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync(KEY_ID, key, {
      requireAuthentication: true,
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
  return key; // hex string; NEVER persisted anywhere else, NEVER logged
}

export async function openDb() {
  const hexKey = await getOrCreateDbKey();
  const sqlite = SQLite.openDatabaseSync('arth.db', { useSQLCipher: true, enableChangeListener: true });
  sqlite.execSync(`PRAGMA key = "x'${hexKey}'"`);                 // unlock cipher
  sqlite.execSync('PRAGMA foreign_keys = ON;');
  const db = drizzle(sqlite, { schema });
  await migrate(db, migrations);                                  // after key, before queries
  return db;
}
```

### App lock & PIN fallback

- The lock screen (Rive/3D mascot, see graphics layer) calls `expo-local-authentication` `authenticateAsync()`.
- **PIN fallback:** if Face ID fails/unavailable, the user enters a 6-digit PIN. The PIN is **not** the DB key. We store a PBKDF2/scrypt hash of the PIN in the Keychain; a correct PIN unlocks the Keychain item that holds the DB key (Keychain `authenticationPrompt` allows device-passcode fallback). The PIN gates *re-entry*; the DB key itself never leaves the Keychain in plaintext beyond the in-memory `PRAGMA key` set.
- The in-memory key string is held only for the lifetime of the DB handle and is never written to MMKV, the DB, logs, or crash reports.

---

## 5. State Management

**Two tiers, clear ownership:**

1. **Persistent / domain state → the SQLite DB, read via Drizzle `useLiveQuery`.** The DB is the single source of truth. With `enableChangeListener: true`, any insert/update/delete re-runs subscribed queries and re-renders affected components automatically. No manual cache.
2. **Ephemeral UI state → Zustand 5.** Active filters, open modals/sheets, draft forms, the amount-keypad buffer, reduce-motion override. None of this is financial truth; it is throwaway view state.

`react-native-mmkv` holds *prefs/flags/cached UI* (theme choice, "seeded" flag, last-used account) — fast synchronous KV. **MMKV never stores financial data.**

### Live query example (source of truth)

```ts
// src/features/accounts/queries.ts
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { sql } from 'drizzle-orm';

export function useAccountBalances() {
  // re-renders whenever any transaction or account row changes
  return useLiveQuery(
    db.select({
      id: accounts.id,
      name: accounts.name,
      balancePaise: sql<number>`a.opening_balance + COALESCE(SUM(/* see §3.12 */), 0)`,
    })
    .from(accounts)
    // … joins/group by from §3.12
  );
}
```

### Zustand example (ephemeral UI)

```ts
// src/store/filters.store.ts
import { create } from 'zustand';

type Period = { fromMs: number; toMs: number };
interface FiltersState {
  period: Period;
  accountId: string | null;
  categoryIds: string[];
  setPeriod: (p: Period) => void;
  toggleCategory: (id: string) => void;
  reset: () => void;
}

export const useFilters = create<FiltersState>((set) => ({
  period: { fromMs: startOfMonthMs(Date.now()), toMs: Date.now() },
  accountId: null,
  categoryIds: [],
  setPeriod: (period) => set({ period }),
  toggleCategory: (id) => set((s) => ({
    categoryIds: s.categoryIds.includes(id)
      ? s.categoryIds.filter((x) => x !== id)
      : [...s.categoryIds, id],
  })),
  reset: () => set({ accountId: null, categoryIds: [] }),
}));
```

### Why no Redux, no TanStack Query

- **No Redux:** there is no shared server cache to normalize and no complex cross-cutting action graph. The DB *is* the normalized store; `useLiveQuery` *is* the subscription. Redux would be ceremony with no payoff.
- **No TanStack Query:** it exists to manage *async server cache* (fetch/refetch/stale/invalidate). We are 100% offline with zero network requests for user data, so there is nothing to cache or invalidate.

---

## 6. Money & Date Handling

### 6.1 Money — integer paise, always

**Rules:**
- Every monetary value in the DB, in props, and in business logic is an **integer number of paise**. `₹1,234.50` is `123450`.
- Floats are forbidden for money. The only place a decimal exists is the *string* the user types and the *string* we display — both flow through `money.ts`.
- All arithmetic (add/sub/multiply-by-count, EMI splits) is integer math; rounding is explicit and centralized.

```ts
// src/lib/money.ts  — the ONLY sanctioned money API
export type Paise = number; // integer

/** "1,234.50" | "1234.5" | 1234.5(rupees) -> 123450 paise. Validates, rejects NaN. */
export function parse(input: string): Paise;

/** 123450 -> "₹1,234.50" using Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}) */
export function format(paise: Paise, opts?: { compact?: boolean }): string;

/** Same as format but returns the bare grouped number, no symbol, for tabular displays. */
export function toDisplay(paise: Paise): string;

export function add(a: Paise, b: Paise): Paise;        // integer
export function sub(a: Paise, b: Paise): Paise;        // integer
export function mul(a: Paise, factor: number): Paise;  // bankers-round to integer paise
export function pct(paise: Paise, basisPoints: number): Paise; // (paise * bp) / 10000, rounded
export function round(x: number): Paise;               // single rounding policy (round-half-to-even)
export function toRupeesNumber(paise: Paise): number;  // for chart axes ONLY, never for storage
```

Indian grouping is delegated to the platform:

```ts
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });
export function format(paise: number) {
  return inr.format(paise / 100); // division happens at the display edge only
}
// => "₹12,34,567.89"  (lakh/crore grouping)
```

### 6.2 Dates — unix-ms, timezone-safe

```ts
// src/lib/date.ts
export type Ms = number; // unix-ms integer

export function now(): Ms;
export function monthKey(ms: Ms): string;          // 'YYYY-MM' in device local time, stable
export function startOfDay(ms: Ms): Ms;
export function startOfMonth(ms: Ms): Ms;
export function endOfMonth(ms: Ms): Ms;
export function addMonths(ms: Ms, n: number): Ms;  // calendar-correct (handles 31->30/28)
export function addDays(ms: Ms, n: number): Ms;
export function formatDate(ms: Ms, fmt?: 'short' | 'long'): string;  // locale-aware
export function clampDayOfMonth(year: number, month: number, day: number): number; // 31 -> 28/30
```

All bucketing for analytics uses these helpers (or SQL `strftime('%Y-%m', occurred_at/1000, 'unixepoch', 'localtime')`) so month boundaries are consistent between SQL and JS.

---

## 7. Business-Logic Modules

All of `src/lib/*` is pure, deterministic, side-effect-free, and **100% unit-tested** (see §12).

### 7.1 amortization.ts

**Reducing-balance EMI** (standard):

```
Let P = principal (paise)
    r = monthly rate = annualRate_bp / 10000 / 12   (decimal, compute-time only)
    n = tenureMonths

EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)     // when r > 0
EMI = P / n                                    // when r == 0 (interest-free)
```

**Flat method:**

```
totalInterest = P * (annualRate_bp/10000) * (n/12)
EMI = (P + totalInterest) / n
// each installment: interestPart = totalInterest/n (constant), principalPart = P/n (constant)
```

**Schedule builder (reducing):**

```
function buildSchedule(loan):
  bal = P
  emi = round( EMI )                       // integer paise via money.round
  rows = []
  for k in 1..n:
    interest      = round(bal * r)         // money.pct
    principalPart = emi - interest
    if k == n: principalPart = bal; emi_k = bal + interest   // absorb rounding drift in last EMI
    bal = bal - principalPart
    rows.push({ installmentNo:k, dueDate: addMonths(start, k), principalPart, interestPart:interest,
                emiAmount: emi, outstandingAfter: max(bal,0), status:'due' })
  return rows
```

The **last installment absorbs all rounding drift** so `SUM(principalPart) === P` exactly (integer-paise invariant — unit tested).

**Prepayment / part-payment simulation:**

```
function simulatePrepay(loan, atInstallmentNo, lumpSum, mode='reduceTenure'):
  rebuild schedule up to atInstallmentNo
  bal = outstandingAfter[atInstallmentNo] - lumpSum
  if mode == 'reduceTenure':  keep emi fixed, recompute remaining n' until bal hits 0
  if mode == 'reduceEMI':     keep n fixed (remaining), recompute emi from bal
  return {
    interestSavedPaise: originalTotalInterest - newTotalInterest,
    monthsReduced:      originalN - newN,
    newEmi, newTenure
  }
```

### 7.2 recurrence.ts

```
function computeNextRunAt(rule, fromMs):
  switch frequency:
    daily:   next = addDays(anchor, interval)
    weekly:  next = next occurrence of `weekday`, stepping `interval` weeks
    monthly: next = addMonths(anchor, interval) on clampDayOfMonth(year,month,day_of_month)
    yearly:  next = addYears(anchor, interval) on clamped day_of_month
  return next > endDate ? null : next
```

```
function materializeDue(rules, asOfMs):
  // called on launch / via background fetch
  for rule where next_run_at <= asOfMs and (end_date is null or next_run_at <= end_date):
     instance = buildTransactionFrom(rule)        // recurringId = rule.id
     if rule.auto_post: insert transaction; bump last_run_at
     else: queue a "confirm" item + (if remind) schedule a local notification
     rule.next_run_at = computeNextRunAt(rule, rule.next_run_at)
```

`day_of_month = 31` on a 30-day month clamps to the 30th (or Feb 28/29) via `clampDayOfMonth`.

### 7.3 budget.ts

```
function monthlyBudget(category, month):
  base = budgets[category, month]?.limit_amount ?? category.default_budget ?? 0
  rolloverIn = budgets[category, month]?.rollover_in ?? 0
  effectiveLimit = base + rolloverIn
  spent = SUM(expense amount where category and occurred_at in month)
  remaining = effectiveLimit - spent
  return { effectiveLimit, spent, remaining, ratio: spent/effectiveLimit }

function computeRolloverInto(nextMonth, category):
  if not category.rollover_enabled: return 0
  prev = monthlyBudget(category, prevMonthKey)
  return max(prev.remaining, 0)        // only positive remainder carries; never negative
```

Over-budget alert fires when `ratio >= 1` (and a warning at a configurable `>= 0.8`). Progress rings (Skia) read `ratio`.

### 7.4 analytics.ts

All aggregates are SQL-first (fast, indexed). Module functions wrap parameterized queries.

```sql
-- Spend by category for a period (donut)
SELECT category_id, SUM(amount) AS total
FROM transactions
WHERE type='expense' AND occurred_at BETWEEN :from AND :to
GROUP BY category_id ORDER BY total DESC;

-- Cashflow in/out per month
SELECT strftime('%Y-%m', occurred_at/1000, 'unixepoch','localtime') AS m,
       SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS inflow,
       SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS outflow
FROM transactions GROUP BY m ORDER BY m;

-- Top merchants
SELECT merchant, SUM(amount) total, COUNT(*) n
FROM transactions WHERE type='expense' AND merchant IS NOT NULL
  AND occurred_at BETWEEN :from AND :to
GROUP BY merchant ORDER BY total DESC LIMIT 10;
```

```
netWorthTrend(): running balance per month from the derived-balance query (§3.12) bucketed by month.

momDelta(metric): (thisMonth - lastMonth) / lastMonth  -> signed %, plain-language label.

anomalyDetection(category):
  // heuristic, explainable
  baseline = median(monthly spend for category over trailing 6 months)
  mad      = median absolute deviation
  if thisMonth.spend > baseline + 2.5 * mad: flag "Unusually high <category> this month"

balanceForecast(account, horizonMonths):
  projected[m] = balance_now
               + Σ(recurring income due in m) - Σ(recurring expense + EMI due in m)
               - avg(discretionary spend last 3 months)
  return projected[]   // feeds the forecast line + insight cards
```

Insight cards are generated from these outputs as plain-language strings (e.g. "You spent 32% more on Food & Dining than last month").

---

## 8. Export Pipeline

```
selection (period / filtered txns)
   ├── PDF:  buildHtmlReport(data)  --expo-print-->  file.pdf
   ├── CSV:  papaparse.unparse(rows)            -->  file.csv
   └── XLSX (optional): SheetJS (loaded from CDN) -> file.xlsx
                                   │
                                   ▼
                       expo-sharing.shareAsync(uri)  → iOS share sheet
```

- **PDF:** `pdf.ts` builds a themed HTML string (tables of transactions, category summary, totals — all amounts via `money.format`) and calls `expo-print` `printToFileAsync({ html })`.
- **CSV:** `csv.ts` maps transactions to flat rows (amounts as `paise/100` decimal strings, dates as ISO) and uses `papaparse.unparse`.
- **XLSX (optional):** SheetJS `xlsx` is **dynamically imported from the official CDN tarball** pinned at **0.18.5**, never from the npm registry.

> ### SECURITY NOTE — XLSX
> **NEVER run `npm install xlsx`.** The npm-published `xlsx` is frozen and the registry version range is affected by **CVE-2023-30533** (prototype pollution). The only sanctioned path is SheetJS **0.18.5 installed from the official SheetJS CDN tarball** (`https://cdn.sheetjs.com/...`). This is documented in `package.json` (a comment + the CDN URL as the dependency source) and enforced in code review. XLSX is an **optional** export; PDF and CSV are the primary formats and have no such caveat.

---

## 9. Backup & Restore

100% offline. Produces a single portable, encrypted file the user can drop in Files/iCloud Drive or AirDrop to a new phone.

### Backup format (versioned)

```
arth-backup-v1.arthbak  (binary)
┌──────────────────────────────────────────────┐
│ header (plaintext JSON):                       │
│   { magic:"ARTHBAK", formatVersion:1,          │
│     schemaVersion:N, createdAt, kdf:"scrypt",  │
│     salt, nonce, attachmentCount }              │
├──────────────────────────────────────────────┤
│ ciphertext (AES-256-GCM):                      │
│   { db: <full table dump as JSON>,             │
│     attachmentsManifest: [{id, name, sha256}], │
│     attachments: [base64 blobs] }              │
└──────────────────────────────────────────────┘
```

### Create

```
function backup(passphrase):
  rows         = dumpAllTables(db)               // ordered, FK-safe
  manifest     = list attachments (uri, sha256, original name)
  payload      = JSON({ db: rows, attachmentsManifest, attachments })
  salt, nonce  = random()
  key          = scrypt(passphrase, salt)        // passphrase-derived; NOT the SQLCipher key
  ciphertext   = AES_256_GCM_encrypt(key, nonce, payload)
  file         = header(plaintext) + ciphertext
  write file -> expo-sharing.shareAsync(file)     // Files / iCloud / AirDrop
```

### Restore

```
function restore(file, passphrase):
  header = parseHeader(file)
  assert header.magic == "ARTHBAK"
  if header.formatVersion not supported: error
  key   = scrypt(passphrase, header.salt)
  data  = AES_256_GCM_decrypt(key, header.nonce, ciphertext)  // GCM tag verifies integrity
  if header.schemaVersion < current: run forward migrations on imported data
  if header.schemaVersion > current: error "backup from a newer app version"
  in a transaction: wipe local tables -> insert imported rows (FK-safe order) -> rewrite attachments
  validate: row counts, FK integrity, money/date type checks
```

The backup passphrase is **independent** of both the SQLCipher key and the app PIN — the user must remember it; it is never stored. The backup is encrypted with a **passphrase-derived key (scrypt/PBKDF2)**, not the device key, so it is portable across devices.

---

## 10. Performance Strategy

- **New Architecture + Hermes V1** baseline: JSI bridging, fast startup, precompiled bytecode.
- **Lists:** FlashList / legend-list for the transaction ledger and analytics lists — cell recycling, stable `keyExtractor`, `getItemType`, fixed-height estimates. Never plain `ScrollView` for long lists.
- **Memoization:** `React.memo` on row components; selectors on Zustand to avoid over-render; `useLiveQuery` results memoized; expensive aggregates pushed to SQL (indexed) rather than computed in JS over large arrays.
- **Charts:** Victory Native XL + Skia render on the GPU/UI thread; pass already-aggregated, small data arrays (computed in SQL). Animate with Reanimated shared values, not state.
- **3D (GLB):** Draco-compressed, **<1–2MB**, **lazy-loaded** behind `React.lazy`/Suspense and only mounted when the relevant screen is focused. **Disabled on low-power mode or `reduce-motion`** (fall back to a static Skia/PNG render). One scene at a time; dispose GL context on blur.
- **Animations:** Reanimated worklets on the UI thread (`react-native-worklets/plugin`); springs over timed easings; respect `AccessibilityInfo.isReduceMotionEnabled`.
- **DB:** indexes per §3.11; `PRAGMA` tuning at open (`journal_mode=WAL`); batch inserts in transactions; live queries scoped narrowly so a single insert doesn't re-render unrelated screens.

---

## 11. Error Handling & Validation

- **`src/lib/validation.ts`** centralizes input rules: amount > 0 and parseable to integer paise; required fields per entity; date within sane range; transfer `accountId !== toAccountId`; rate/tenure positive; budget month format. Returns typed `Result<T, ValidationError[]>`. Forms render field-level errors from this.
- **DB-level guards:** CHECK constraints (§3) on enums; `foreign_keys = ON`; NOT NULL on money/dates. The DB rejects malformed writes even if a UI path misses a check.
- **Error boundaries:** an app-root `<ErrorBoundary>` (per-feature boundaries on heavy screens like analytics/3D) renders a recoverable fallback instead of a white screen; logs to an in-app debug log (never to a network).
- **States everywhere:** every screen/list implements **empty**, **loading**, and **error** states (Lottie empty states, skeletons, retry). No silent failures.
- **Money/date correctness:** all arithmetic via `money.ts`/`date.ts`; the integer-paise invariant (e.g. amortization sum == principal) is asserted in code and tested.

---

## 12. Testing Strategy (TDD)

**Test-first.** Business logic is written against failing tests; high coverage is required on `lib/`.

### Unit (Jest) — all of `src/lib/*`, queries, store reducers
Targeted **≥ 95% coverage** on `money`, `amortization`, `recurrence`, `budget`, `analytics`, `backup`; **≥ 90%** overall on `lib/`.

Example test names:
- `money.test.ts`: `parse("12,34,567.89") => 123456789 paise`; `format(123450) => "₹1,234.50"`; `add/sub are integer`; `mul rounds half-to-even`; `rejects NaN/negative`.
- `amortization.test.ts`: `reducing EMI matches bank formula`; `flat method splits constant`; `schedule sum(principalPart) === principal`; `zero-rate loan => P/n`; `prepayment reduceTenure saves expected interest`.
- `recurrence.test.ts`: `monthly day_of_month=31 clamps to Feb 28`; `weekly interval=2 skips a week`; `materializeDue auto-posts then bumps next_run_at`; `end_date stops the rule`.
- `budget.test.ts`: `rollover carries only positive remainder`; `default_budget seeds month`; `ratio>=1 flags over-budget`.
- `analytics.test.ts`: `spend-by-category groups correctly`; `MoM delta sign`; `anomaly flags >2.5 MAD`; `forecast nets recurring in/out`.
- `backup.test.ts`: `roundtrip backup->restore preserves all rows`; `wrong passphrase fails GCM tag`; `newer schemaVersion rejected`.
- `date.test.ts`: `monthKey stable across DST`; `addMonths handles 31->30`.

### Component (React Native Testing Library)
Colocated `features/<feature>/__tests__`. Examples: `AmountKeypad enters and formats paise`; `TransactionRow swipe reveals delete`; `BudgetRing shows over-budget color at ratio>=1`; `AccountList renders empty state`.

### E2E (Maestro) — `maestro/` flows
`onboarding.yaml` (lock + create account + seed), `add-expense.yaml` (quick keypad add appears in ledger + updates balance), `create-goal-car.yaml`, `add-loan-amortization.yaml`, `backup-restore.yaml`, `export-pdf.yaml`. Run on the iOS simulator.

**Gate:** CI (or local pre-push) runs `jest --coverage` + lint + typecheck; coverage thresholds enforced in jest config.

---

## 13. Folder Structure & Path Aliases

```
src/
  app/            App root; providers: theme, db, gesture-handler-root, safe-area; root navigator
  navigation/     RootNavigator, BottomTabs (native), feature stacks, navigation types
  features/<feature>/
     screens/  components/  hooks/  queries.ts (drizzle)  <feature>.types.ts  __tests__/
     # features: onboarding, security, dashboard, accounts, transactions, categories,
     #           recurring, budgets, goals, loans, analytics, search, export, backup, settings
  db/             schema.ts, client.ts (SQLCipher + key lifecycle), migrations/, seed.ts, index.ts
  ui/             design-system primitives (react-native-reusables): Text, Button, Card, Sheet,
                  Input, AmountKeypad, ProgressRing, Tag, EmptyState, …
  graphics/       lottie/  rive/  three/ (GLB loaders + Scene components)  skia/
  theme/          tokens.ts, colors.ts, typography.ts, ThemeProvider, useTheme
  lib/            money.ts, date.ts, amortization.ts, recurrence.ts, budget.ts, analytics.ts,
                  csv.ts, pdf.ts, backup.ts (encrypt/decrypt), id.ts, validation.ts
  store/          zustand: ui.store.ts, filters.store.ts
  hooks/          shared cross-feature hooks
  constants/      preset categories, icon sets
  assets/         fonts, lottie json, rive, glb, images, brand
Root: drizzle.config.ts, tailwind.config.js, babel.config.js, metro.config.js, app.config.ts,
      tsconfig.json (path alias @/* -> src/*), jest config, .eslintrc, .prettierrc, maestro/
```

**Naming:** Components `PascalCase.tsx`; hooks `useX.ts`; libs `camelCase.ts`; tests `*.test.ts(x)` colocated in `__tests__`.

**Path aliases:** `tsconfig.json` maps `@/* -> src/*`. Expo's Metro resolves these `tsconfig` paths automatically at runtime (no `babel-plugin-module-resolver` needed); Jest maps them via `moduleNameMapper`; and `babel.config.js` adds `react-native-worklets/plugin` (Reanimated v4, must be last) plus the `inline-import` plugin (Drizzle `.sql` migrations).

---

## 14. Build, Signing & Release

### Continuous Native Generation (CNG)
We do **not** check in `ios/`/`android/` by default. `expo prebuild` generates native projects from `app.config.ts` + config plugins. This keeps upgrades clean and makes the Android port a regenerate step.

### app.config.ts essentials

```ts
// app.config.ts
export default {
  name: 'Arth',
  slug: 'arth',
  scheme: 'arth',
  newArchEnabled: true,                          // New Architecture (Fabric/Hermes) — required
  ios: {
    bundleIdentifier: 'com.arup.arth',
    supportsTablet: true,
    infoPlist: {
      NSFaceIDUsageDescription: 'Arth uses Face ID to unlock your encrypted financial data.',
      NSPhotoLibraryUsageDescription: 'Attach receipt photos to your transactions.',
      NSPhotoLibraryAddUsageDescription: 'Save exported reports to your photo library.',
      UIFileSharingEnabled: true,                // expose exports/backups in Files
      LSSupportsOpeningDocumentsInPlace: true,   // import a backup from Files
      UIBackgroundModes: ['fetch'],              // materialize recurring instances
    },
  },
  plugins: [
    'expo-sqlite',                               // SQLCipher build flag
    'expo-secure-store',
    'expo-local-authentication',
    'expo-print',
    'expo-sharing',
    // rive-react-native, react-native-skia, @react-three/fiber+expo-gl, lottie,
    // reanimated/worklets, gesture-handler, react-native-bottom-tabs config plugins
  ],
};
```

### Local build with Arup's own Apple certificates

- **Dev/run:** `expo run:ios` (prebuild + Xcode build to simulator/device) for the day-to-day iterate-and-verify loop (the build order in plan.md (§6 — Roadmap/Phases) verifies each step on the simulator before moving on).
- **Release:** `eas build --local --platform ios` produces a signed `.ipa` **on Arup's machine using Arup's own Apple Developer certificates & provisioning profile** — **no Expo cloud build required**. Signing is local; the project never uploads source or keys to Expo's servers.
- **No backend to deploy.** "Release" is just a signed local archive installed on Arup's iPhone (or distributed ad-hoc / via TestFlight if Arup later chooses).
- **Android (future):** the same `app.config.ts` + plugins regenerate an Android project via `expo prebuild --platform android`; `lib/` and `db/` are already portable.

### Required Info.plist entries (summary)
- `NSFaceIDUsageDescription` — Face ID app lock + Keychain key release (mandatory).
- `NSPhotoLibraryUsageDescription` / `NSPhotoLibraryAddUsageDescription` — receipt photos & saving reports.
- `UIFileSharingEnabled` + `LSSupportsOpeningDocumentsInPlace` — share/import encrypted backups via Files/iCloud.
- `UIBackgroundModes: [fetch]` — wake to materialize due recurring transactions and fire reminders.

---

*This document is the canonical source for Arth's data model and engineering design. Product and design docs reference it; any change to the schema, money/date rules, encryption, or folder structure is made here first.*
