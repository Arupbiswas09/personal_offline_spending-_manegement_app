import type { CategoryKind } from '@/db/schema';

/**
 * Seed categories created on first run (architecture.md §3.14).
 * This is the SINGLE SOURCE OF TRUTH for preset category colors/icons; the
 * persisted `categories.color` is taken from here. frontend.md's palette
 * references these values.
 */
export interface PresetCategory {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}

export const PRESET_CATEGORIES: readonly PresetCategory[] = [
  // expense
  { name: 'Grocery', kind: 'expense', icon: 'cart', color: '#34d399' },
  { name: 'Food & Dining', kind: 'expense', icon: 'utensils', color: '#fbbf24' },
  { name: 'Fuel / Petrol', kind: 'expense', icon: 'fuel', color: '#f87171' },
  { name: 'AI Tools / Subs', kind: 'expense', icon: 'sparkles', color: '#a78bfa' },
  { name: 'Salon', kind: 'expense', icon: 'scissors', color: '#f472b6' },
  { name: 'Rent', kind: 'expense', icon: 'home', color: '#60a5fa' },
  { name: 'Utilities', kind: 'expense', icon: 'bolt', color: '#22d3ee' },
  { name: 'Shopping', kind: 'expense', icon: 'bag', color: '#c084fc' },
  { name: 'Health', kind: 'expense', icon: 'heart', color: '#fb7185' },
  { name: 'Travel', kind: 'expense', icon: 'plane', color: '#38bdf8' },
  { name: 'EMI', kind: 'expense', icon: 'bank', color: '#94a3b8' },
  // income
  { name: 'Salary', kind: 'income', icon: 'briefcase', color: '#10b981' },
  { name: 'Freelancing', kind: 'income', icon: 'laptop', color: '#14b8a6' },
  { name: 'Other Income', kind: 'income', icon: 'plus', color: '#2dd4bf' },
] as const;
