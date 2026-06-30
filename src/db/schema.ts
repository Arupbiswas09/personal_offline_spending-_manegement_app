/**
 * schema.ts — the full on-device data model (architecture.md §3).
 *
 * Conventions:
 *  - ids are text UUIDs (lib/id.makeId()).
 *  - timestamps are integer unix-MILLISECONDS.
 *  - money columns are integer PAISE (never floats).
 *  - enums are text columns with a CHECK constraint AND a TS const-union.
 *  - interest rate is stored as integer BASIS POINTS (9.5% => 950).
 */
import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  index,
  uniqueIndex,
  check,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core';

// --- shared column builders ---
const pk = () => text('id').primaryKey();
const createdAt = () => integer('created_at').notNull();
const updatedAt = () => integer('updated_at').notNull();
const money = (name: string) => integer(name).notNull();
const boolInt = (name: string) =>
  integer(name, { mode: 'boolean' }).notNull().default(false);

// --- compile-time enums (single source of truth, reused in CHECKs) ---
export const ACCOUNT_TYPES = ['bank', 'cash', 'wallet', 'card', 'investment'] as const;
export const CATEGORY_KINDS = ['expense', 'income'] as const;
export const TXN_TYPES = ['income', 'expense', 'transfer'] as const;
export const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export const GOAL_KINDS = ['car', 'home', 'travel', 'gadget', 'emergency', 'custom'] as const;
export const GOAL_STATUSES = ['active', 'achieved', 'paused'] as const;
export const LOAN_METHODS = ['reducing', 'flat'] as const;
export const LOAN_STATUSES = ['active', 'closed'] as const;
export const SCHEDULE_STATUSES = ['due', 'paid', 'prepaid', 'skipped'] as const;
export const CONTRIB_SOURCES = ['manual', 'auto', 'sweep'] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];
export type CategoryKind = (typeof CATEGORY_KINDS)[number];
export type TxnType = (typeof TXN_TYPES)[number];
export type Frequency = (typeof FREQUENCIES)[number];
export type GoalKind = (typeof GOAL_KINDS)[number];
export type GoalStatus = (typeof GOAL_STATUSES)[number];
export type LoanMethod = (typeof LOAN_METHODS)[number];
export type LoanStatus = (typeof LOAN_STATUSES)[number];
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];
export type ContribSource = (typeof CONTRIB_SOURCES)[number];

/** Structured metadata for a goal (e.g. a car's make/model/price). */
export interface GoalMeta {
  make?: string;
  model?: string;
  variant?: string;
  pricePaise?: number;
  [key: string]: unknown;
}

// helper: build a CHECK clause `col IN ('a','b',...)`
const inList = (col: string, values: readonly string[]) =>
  sql.raw(`${col} IN (${values.map((v) => `'${v}'`).join(', ')})`);

// --- accounts ---
export const accounts = sqliteTable(
  'accounts',
  {
    id: pk(),
    name: text('name').notNull(),
    type: text('type').notNull(),
    openingBalance: money('opening_balance'),
    currency: text('currency').notNull().default('INR'),
    icon: text('icon'),
    color: text('color'),
    isArchived: boolInt('is_archived'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check('accounts_type_chk', inList('type', ACCOUNT_TYPES))],
);

// --- categories (self-referencing parent) ---
export const categories = sqliteTable(
  'categories',
  {
    id: pk(),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    icon: text('icon'),
    color: text('color'),
    parentId: text('parent_id').references((): AnySQLiteColumn => categories.id),
    isPreset: boolInt('is_preset'),
    defaultBudget: integer('default_budget'), // nullable integer paise
    rolloverEnabled: boolInt('rollover_enabled'),
    sortOrder: integer('sort_order').notNull().default(0),
    isArchived: boolInt('is_archived'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('categories_kind_chk', inList('kind', CATEGORY_KINDS)),
    index('categories_parent_idx').on(t.parentId),
  ],
);

// --- recurring_rules (declared before transactions for the FK reference) ---
export const recurringRules = sqliteTable(
  'recurring_rules',
  {
    id: pk(),
    type: text('type').notNull(),
    amount: money('amount'),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    frequency: text('frequency').notNull(),
    interval: integer('interval').notNull().default(1),
    dayOfMonth: integer('day_of_month'),
    weekday: integer('weekday'),
    startDate: integer('start_date').notNull(),
    endDate: integer('end_date'),
    nextRunAt: integer('next_run_at').notNull(),
    lastRunAt: integer('last_run_at'),
    autoPost: boolInt('auto_post'),
    remind: boolInt('remind'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('recurring_type_chk', inList('type', TXN_TYPES)),
    check('recurring_freq_chk', inList('frequency', FREQUENCIES)),
    index('recurring_next_run_idx').on(t.nextRunAt),
  ],
);

// --- transactions ---
export const transactions = sqliteTable(
  'transactions',
  {
    id: pk(),
    type: text('type').notNull(),
    amount: money('amount'), // always positive; sign derives from type
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    toAccountId: text('to_account_id').references(() => accounts.id), // transfers only
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    merchant: text('merchant'),
    occurredAt: integer('occurred_at').notNull(),
    recurringId: text('recurring_id').references(() => recurringRules.id),
    receiptUri: text('receipt_uri'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('txn_type_chk', inList('type', TXN_TYPES)),
    index('txn_occurred_idx').on(t.occurredAt),
    index('txn_category_idx').on(t.categoryId),
    index('txn_account_idx').on(t.accountId),
  ],
);

// --- tags + transaction_tags (many-to-many) ---
export const tags = sqliteTable('tags', {
  id: pk(),
  name: text('name').notNull(),
  color: text('color'),
});

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.transactionId, t.tagId] })],
);

// --- budgets ---
export const budgets = sqliteTable(
  'budgets',
  {
    id: pk(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    month: text('month').notNull(), // 'YYYY-MM'
    limitAmount: money('limit_amount'),
    rolloverIn: money('rollover_in').default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('budgets_cat_month_uq').on(t.categoryId, t.month)],
);

// --- goals + goal_contributions ---
export const goals = sqliteTable(
  'goals',
  {
    id: pk(),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    targetAmount: money('target_amount'),
    targetDate: integer('target_date'),
    monthlyContribution: integer('monthly_contribution'),
    imageUri: text('image_uri'),
    logoUri: text('logo_uri'),
    modelUri: text('model_uri'), // GLB for 3D car/badge
    color: text('color'),
    priority: integer('priority').notNull().default(0),
    status: text('status').notNull().default('active'),
    meta: text('meta', { mode: 'json' }).$type<GoalMeta>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('goals_kind_chk', inList('kind', GOAL_KINDS)),
    check('goals_status_chk', inList('status', GOAL_STATUSES)),
  ],
);

export const goalContributions = sqliteTable(
  'goal_contributions',
  {
    id: pk(),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    amount: money('amount'),
    occurredAt: integer('occurred_at').notNull(),
    source: text('source').notNull().default('manual'),
    transactionId: text('transaction_id').references(() => transactions.id),
    createdAt: createdAt(),
  },
  (t) => [
    check('contrib_source_chk', inList('source', CONTRIB_SOURCES)),
    index('contrib_goal_idx').on(t.goalId),
  ],
);

// --- loans + loan_schedule ---
export const loans = sqliteTable(
  'loans',
  {
    id: pk(),
    name: text('name').notNull(),
    lender: text('lender'),
    principal: money('principal'),
    annualRate: integer('annual_rate').notNull(), // basis points (9.5% => 950)
    tenureMonths: integer('tenure_months').notNull(),
    method: text('method').notNull(),
    startDate: integer('start_date').notNull(),
    emiAmount: money('emi_amount'),
    emiDay: integer('emi_day'),
    accountId: text('account_id').references(() => accounts.id),
    status: text('status').notNull().default('active'),
    imageUri: text('image_uri'),
    logoUri: text('logo_uri'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('loans_method_chk', inList('method', LOAN_METHODS)),
    check('loans_status_chk', inList('status', LOAN_STATUSES)),
  ],
);

export const loanSchedule = sqliteTable(
  'loan_schedule',
  {
    id: pk(),
    loanId: text('loan_id')
      .notNull()
      .references(() => loans.id, { onDelete: 'cascade' }),
    installmentNo: integer('installment_no').notNull(),
    dueDate: integer('due_date').notNull(),
    principalPart: money('principal_part'),
    interestPart: money('interest_part'),
    emiAmount: money('emi_amount'),
    outstandingAfter: money('outstanding_after'),
    status: text('status').notNull().default('due'),
    paidAt: integer('paid_at'),
    transactionId: text('transaction_id').references(() => transactions.id),
  },
  (t) => [
    check('schedule_status_chk', inList('status', SCHEDULE_STATUSES)),
    index('schedule_loan_idx').on(t.loanId),
  ],
);

// --- attachments ---
export const attachments = sqliteTable('attachments', {
  id: pk(),
  transactionId: text('transaction_id')
    .notNull()
    .references(() => transactions.id, { onDelete: 'cascade' }),
  uri: text('uri').notNull(),
  kind: text('kind').notNull(), // 'receipt' | 'image'
  createdAt: createdAt(),
});

// Convenience inferred types for app code.
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type RecurringRule = typeof recurringRules.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type GoalContribution = typeof goalContributions.$inferSelect;
export type Loan = typeof loans.$inferSelect;
export type LoanScheduleRow = typeof loanSchedule.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Attachment = typeof attachments.$inferSelect;

export const schema = {
  accounts,
  categories,
  recurringRules,
  transactions,
  tags,
  transactionTags,
  budgets,
  goals,
  goalContributions,
  loans,
  loanSchedule,
  attachments,
};
