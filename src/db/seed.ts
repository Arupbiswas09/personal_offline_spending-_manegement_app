import { sql } from 'drizzle-orm';
import type { DB } from './client';
import { categories } from './schema';
import { PRESET_CATEGORIES } from '@/constants/presetCategories';
import { makeId } from '@/lib/id';

/**
 * Seed the preset categories on first run. Idempotent: a no-op if any category
 * already exists (architecture.md §3.14).
 */
export async function seedPresetCategories(db: DB): Promise<void> {
  const rows = await db.select({ count: sql<number>`count(*)` }).from(categories);
  const count = rows[0]?.count ?? 0;
  if (count > 0) return;

  const now = Date.now();
  await db.insert(categories).values(
    PRESET_CATEGORIES.map((c, i) => ({
      id: makeId(),
      name: c.name,
      kind: c.kind,
      icon: c.icon,
      color: c.color,
      isPreset: true,
      rolloverEnabled: false,
      sortOrder: i,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
