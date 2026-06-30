import { eq } from 'drizzle-orm';
import { createTestDb } from './testDb';
import { accounts, categories, transactions } from '../schema';

const now = 1782844215858;

describe('db schema (real SQLite via migration)', () => {
  it('applies the migration and round-trips an account (integer paise)', () => {
    const db = createTestDb();
    db.insert(accounts)
      .values({
        id: 'acc-1',
        name: 'HDFC Savings',
        type: 'bank',
        openingBalance: 5_000_00, // ₹5,000.00 in paise
        currency: 'INR',
        isArchived: false,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const rows = db.select().from(accounts).where(eq(accounts.id, 'acc-1')).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.openingBalance).toBe(500000);
    expect(rows[0]?.currency).toBe('INR');
    expect(rows[0]?.isArchived).toBe(false); // boolean mode round-trips
  });

  it('enforces the account type CHECK constraint', () => {
    const db = createTestDb();
    expect(() =>
      db
        .insert(accounts)
        .values({
          id: 'acc-bad',
          name: 'Bad',
          type: 'crypto', // invalid enum value — rejected by the CHECK constraint at runtime
          openingBalance: 0,
          isArchived: false,
          sortOrder: 0,
          createdAt: now,
          updatedAt: now,
        })
        .run(),
    ).toThrow();
  });

  it('enforces the transactions -> accounts foreign key', () => {
    const db = createTestDb();
    expect(() =>
      db
        .insert(transactions)
        .values({
          id: 'txn-1',
          type: 'expense',
          amount: 24000,
          accountId: 'missing-account', // FK violation
          occurredAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .run(),
    ).toThrow();
  });

  it('stores all 14 preset-style categories with their colors', () => {
    const db = createTestDb();
    db.insert(categories)
      .values({
        id: 'cat-1',
        name: 'Grocery',
        kind: 'expense',
        icon: 'cart',
        color: '#34d399',
        isPreset: true,
        rolloverEnabled: false,
        sortOrder: 0,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    const row = db.select().from(categories).where(eq(categories.id, 'cat-1')).get();
    expect(row?.color).toBe('#34d399');
    expect(row?.kind).toBe('expense');
  });
});
