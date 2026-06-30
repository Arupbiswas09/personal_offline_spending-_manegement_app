---
name: arth-feature-builder
description: >-
  Playbook for building or modifying any feature module in the Arth personal
  finance app (Expo SDK 56, RN 0.85, New Architecture, TypeScript strict,
  offline-only, SQLCipher + Drizzle, integer-paise money). Use this whenever you
  add a new feature under src/features/<feature>/ or modify an existing one, to
  hit the "no bugs, no edge cases" bar via strict TDD, the design system, and
  the quality gate.
---

# Arth Feature Builder — Skill / Playbook

This is the canonical "how we build a feature here" playbook for **Arth** (Arup's
single-user, offline-first iOS personal finance tracker). Follow it top to bottom.
It encodes the project's TDD discipline, money/date correctness, design-system
usage, and the quality gate that every feature must pass before it is "done."

The architecture, data model (DDL), and full feature set live in `architecture.md`.
The screen specs, tokens, and component contracts live in `frontend.md`. This skill
tells you the **process**; those docs tell you the **content**. Never contradict them.

---

## 1. When to use

Use this skill when you are doing ANY of the following:

- Adding a new feature module under `src/features/<feature>/`
  (onboarding, security, dashboard, accounts, transactions, categories,
  recurring, budgets, goals, loans, analytics, search, export, backup, settings).
- Modifying an existing feature (new screen, new query, new business rule, bug fix).
- Adding or changing business logic in `src/lib/`
  (`money.ts`, `date.ts`, `amortization.ts`, `recurrence.ts`, `budget.ts`,
  `analytics.ts`, `csv.ts`, `pdf.ts`, `backup.ts`, `validation.ts`).
- Adding or changing a Drizzle query (`features/<feature>/queries.ts`) or the
  schema (`src/db/schema.ts`).

If you are only editing a doc or a config file, you don't need the full workflow —
but you DO still owe the relevant parts of the quality checklist (Section 3).

> Rule of thumb: if your change can affect money, dates, balances, the DB, or
> what the user sees on screen, run the full workflow.

---

## 2. The TDD feature workflow (step by step)

Do these IN ORDER. Do not skip ahead to the screen before the logic is green.
Each numbered step is a gate; do not proceed until it passes.

### (a) Write the FAILING unit tests first — business logic + query

Before writing any implementation:

1. Identify the pure business logic this feature needs. If it touches money,
   amortization, recurrence, budget rollover, analytics aggregation, or
   encryption, the logic belongs in `src/lib/`, NOT in the component.
2. Create/extend the colocated test file:
   - lib logic → `src/lib/__tests__/<name>.test.ts`
   - feature query → `src/features/<feature>/__tests__/queries.test.ts`
3. Write tests that assert the CONTRACT, including edge cases up front:
   - Money: amounts in **integer paise**; rounding (banker's vs half-up per
     `money.ts` contract); zero; negative (refunds/transfers); very large
     (crore-scale) values; parse of bad input ("", "abc", "1.999", "₹1,00,000").
   - Dates: timezone-safe boundaries (month start/end at local midnight stored as
     unix-ms), DST, leap years, "today" determinism (inject a clock, never call
     `Date.now()` directly in logic).
   - Recurrence: monthly on day 31 in a 30-day month, weekly intervals, end_date,
     next_run computation, catch-up of missed runs.
   - Amortization: reducing vs flat, last-installment rounding so the schedule
     sums EXACTLY to principal+interest in paise, prepayment (interest saved,
     tenure reduced).
   - Budgets: rollover_in carry, over-budget, zero limit, mid-month edits.
   - Queries: empty table → empty result; derived balance =
     `opening_balance + SUM(transactions)`; transfers affect both accounts;
     filtering by period/account/category/tag; grouped aggregates.
4. For DB query tests, run against a real in-memory/temp SQLite using the SAME
   Drizzle schema (`src/db/schema.ts`) and migrations — do not mock SQL.
5. **Run the tests and SEE THEM FAIL** for the right reason (not import errors).
   A test that has never been red is not trusted.

```
npx jest src/lib/__tests__/<name>.test.ts
npx jest src/features/<feature>/__tests__/queries.test.ts
```

### (b) Implement lib + queries to GREEN

1. Implement the `src/lib/` function(s) using existing utilities:
   - All money via `src/lib/money.ts` (parse/format/round/add/sub/mul/percent).
     Never do raw `+ - * /` on rupee floats anywhere.
   - All dates via `src/lib/date.ts` (unix-ms, start/end of period, formatting).
   - Generate ids via `src/lib/id.ts` (uuid text).
   - Validate inputs via `src/lib/validation.ts`.
2. Implement the Drizzle query in `features/<feature>/queries.ts`:
   - Read queries used by the UI must be exposed for **`useLiveQuery`** so the UI
     re-renders on DB change.
   - Derive balances/aggregates in SQL (`SUM`, `GROUP BY`, `strftime`) — never
     recompute mutable balances in JS, never store them.
   - Use the declared indexes; ensure new query paths have an index in
     `schema.ts` (and a migration) if they filter/sort hot columns.
3. Run the tests until fully green. Refactor under green. Do not add behavior the
   tests don't cover — if you need new behavior, add a failing test first.

### (c) Build the screen / components from frontend.md

1. Build screens in `features/<feature>/screens/` and feature-local pieces in
   `features/<feature>/components/`.
2. Compose UI from the design system in `src/ui/` (react-native-reusables
   primitives owned in-repo): `Text`, `Button`, `Card`, `Sheet`, `Input`,
   `AmountKeypad`, `ProgressRing`, `Tag`, `EmptyState`, etc. Do NOT reinvent a
   primitive that already exists in `src/ui/`.
3. Style ONLY with NativeWind classes bound to theme tokens
   (`src/theme/tokens.ts`, `colors.ts`, `typography.ts`). No hardcoded hex, no
   inline color literals, no magic spacing — use the token scale.
4. Money is **amount-first**: expense/income add uses `AmountKeypad`; display
   rupees via `money.ts` formatter (`Intl.NumberFormat('en-IN', {style:'currency',
   currency:'INR'})`) with Indian lakh/crore grouping. Animated count-up for hero
   numbers where the spec calls for it.
5. Read data via the `useLiveQuery` query from step (b) — the DB is the single
   source of truth. Use **Zustand stores** (`src/store/ui.store.ts`,
   `filters.store.ts`) ONLY for ephemeral UI state (active filters, open modals,
   draft forms) — never as a cache of DB data.
6. Lists use FlashList / legend-list with stable `keyExtractor` and memoized row
   components. Heavy graphics (Rive, three.js GLB scenes from `src/graphics/`) are
   lazy-loaded and gated by reduce-motion / low-power.

### (d) Wire navigation

1. Register the screen in the feature stack and the root navigator
   (`src/navigation/`), using native-stack and the native bottom tabs.
2. Add/extend strongly-typed params in the navigation types — no `any`, no
   untyped `route.params`.
3. Provide gesture affordances per spec (swipe between tabs, swipe-to-delete on
   rows, draggable bottom sheets, long-press quick-add) using
   gesture-handler v2 + Reanimated v4, on the UI thread.
4. Add haptics on key actions (add/save/delete/goal-achieved) per art direction.

### (e) Handle loading / empty / error states (REQUIRED, not optional)

Every screen and every data-bound section must explicitly render all four:

- **Loading**: skeleton or spinner while the first query resolves (Skia/Lottie
  per spec) — never a blank flash.
- **Empty**: a real `EmptyState` from `src/ui/` with copy + a primary action
  (e.g. "Add your first account") + the matching Lottie/3D where specified.
- **Error**: caught DB/IO/validation failures shown as a recoverable message
  with a retry; never an unhandled throw or silent failure.
- **Populated**: the normal state.

Validation errors (bad amount, missing required field, negative where not
allowed) surface inline on the form, derived from `validation.ts`.

### (f) RNTL component test

1. Add `features/<feature>/__tests__/<Screen>.test.tsx`.
2. Render with the app providers (theme, db, gesture root) via a shared test
   wrapper. Use a seeded in-memory DB so `useLiveQuery` returns real rows.
3. Assert:
   - Empty state renders when there's no data; primary action present.
   - Populated state renders correct, correctly-formatted INR values.
   - A core interaction works (e.g. submit add-expense → row appears because the
     live query re-fires).
   - Accessibility: query by accessible role/label (this doubles as a VoiceOver
     label check).
4. Test behavior the user sees, not implementation details. Run to green:
   ```
   npx jest src/features/<feature>
   ```

### (g) Run on the iOS simulator and verify by hand

This step is mandatory — a feature is not real until it runs.

```
npx expo run:ios
```

Then physically verify on the simulator:
- The happy path works end to end.
- Empty → populated transitions (add data, watch the UI update live — confirms
  `enableChangeListener` reactivity, no stale UI, no manual refresh needed).
- Money renders with correct ₹ lakh/crore grouping; no float artifacts.
- Swipe/long-press gestures and haptics fire.
- 60fps: scroll the list, open sheets, run animations — no jank; 3D/Rive
  lazy-loads and respects reduce-motion.
- Toggle Dark/Light and Dynamic Type (large text) — layout holds.
- Turn on VoiceOver briefly — labels read sensibly.

### (h) Add a Maestro happy-path E2E flow

1. Add `maestro/<feature>-happy-path.yaml`.
2. Script the primary user journey (e.g. open tab → tap add → enter amount on
   keypad → pick category/account → save → see it in the list with the right
   total).
3. Run it against the simulator build and confirm it passes:
   ```
   maestro test maestro/<feature>-happy-path.yaml
   ```

---

## 3. Quality checklist — the "no bugs / no edge cases" gate

Every box must be checked before the feature is done. Treat an unchecked box as a
blocking bug.

- [ ] **Money is integer paise everywhere.** Storage, arithmetic, and comparisons
      use paise via `money.ts`. No floats/doubles for money. No `parseFloat`/`+`/`*`
      on rupee values. Conversion happens only at the formatting boundary.
- [ ] **Input validation.** Every user input is validated via `validation.ts`:
      amount > 0 where required, required fields present, sane ranges (rate,
      tenure, dates), transfer source ≠ destination. Invalid input cannot be saved.
- [ ] **Timezone-safe dates.** All timestamps are unix-ms integers via `date.ts`.
      Period boundaries computed at local time; no naive `new Date(string)`; logic
      uses an injectable clock so tests are deterministic. Leap year / month-end /
      DST handled.
- [ ] **Loading / empty / error states present** on every screen and data section
      (Section 2e). No blank flashes, no unhandled throws.
- [ ] **VoiceOver labels.** Interactive and informational elements have meaningful
      `accessibilityLabel`/`accessibilityRole`; amounts read as currency, not raw
      digits. Verified by RNTL accessible queries and a sim pass.
- [ ] **Reduce-motion respected.** Count-up, springs, Lottie, Rive, and 3D check
      reduce-motion / low-power and degrade to static. No motion-only information.
- [ ] **Live-query reactivity — no stale UI.** Data is read through Drizzle
      `useLiveQuery`; the underlying DB client has `enableChangeListener: true`.
      Mutations re-render dependent screens automatically; no manual refetch, no
      duplicated cached copies in Zustand.
- [ ] **No hardcoded colors / spacing / type.** Only NativeWind classes bound to
      theme tokens. Works in both dark (default) and light themes.
- [ ] **Types strict, no `any`.** TypeScript strict passes; navigation params,
      query results, and props are fully typed. `npx tsc --noEmit` clean.
- [ ] **Tests passing and meaningful.** Unit tests cover the lib logic and query
      edge cases; component test covers empty + populated + a real interaction +
      a11y. Tests were seen red before green. Coverage on business logic is high
      (money/amortization/recurrence/budget/analytics/backup).
- [ ] **Performance.** Lists are FlashList/legend-list with memoized rows + stable
      keys; expensive derivations memoized; 3D/Rive lazy-loaded and gated; 60fps
      verified on the simulator.
- [ ] **Migration present** if `schema.ts` changed — generated, committed, and the
      preset `seed.ts` still applies cleanly on a fresh install.
- [ ] **Security intact.** SQLCipher stays on; the random key lives in Keychain via
      expo-secure-store behind Face ID; nothing secret is logged or hardcoded.
- [ ] **Lint/format clean.** ESLint + Prettier pass.

---

## 4. Common pitfalls to AVOID

- **Float money.** Doing `total += price * qty` on rupees, storing `12.5`, or
  formatting before summing. Always paise + `money.ts`. Rounding only at the
  defined boundary so schedules/totals reconcile to the exact paise.
- **Forgetting `enableChangeListener: true`** on the SQLite client (or reading
  outside `useLiveQuery`) → UI shows stale data after a mutation. Always read
  through live queries.
- **Hardcoding / logging the SQLCipher key.** The key MUST be random-generated and
  stored in the iOS Keychain via expo-secure-store, gated by Face ID. Never a
  literal in source, never in MMKV, never in logs.
- **Blocking the JS thread with heavy 3D.** Loading uncompressed/large GLB,
  rendering three.js eagerly, or running it during navigation transitions →
  dropped frames. GLB must be Draco-compressed (<1–2MB), lazy-loaded, and disabled
  on low-power / reduce-motion. Keep animations on the UI thread (Reanimated
  worklets via `react-native-worklets/plugin`).
- **`npm install xlsx`.** Forbidden — the frozen 0.18.5 on npm has CVE-2023-30533.
  Optional `.xlsx` export uses SheetJS installed **from the CDN tarball only**.
  PDF via expo-print, CSV via papaparse, sharing via expo-sharing.
- **Missing migration.** Editing `schema.ts` without generating/committing a
  Drizzle migration → fresh installs and upgrades break. Generate the migration
  and verify `seed.ts` still runs.
- **Storing derived balances.** Balances/net worth/aggregates are DERIVED in SQL
  (`opening_balance + SUM(...)`). Never persist a mutable running balance.
- **Naive dates.** `new Date('2026-06-30')` (UTC-parsed), using `Date.now()` inside
  logic, or string date math. Use `date.ts` + injectable clock.
- **Reinventing UI / using Redux or TanStack Query.** Use `src/ui/` primitives and
  tokens; ephemeral state is Zustand only. The app is offline — no TanStack Query,
  no Redux, no network calls for user data.
- **Skipping the simulator run** because "the tests pass." Tests don't catch jank,
  layout breakage under Dynamic Type, gesture/haptic feel, or reactivity gaps.

---

## 5. Definition of done (a feature is DONE when…)

1. Business logic lives in `src/lib/` (or the feature query), is pure where
   possible, and is covered by unit tests that were red before green — including
   the money/date/recurrence/amortization/budget/analytics edge cases relevant to
   it.
2. Reads go through a Drizzle `useLiveQuery`; the DB (SQLCipher) is the single
   source of truth and the UI updates live with no manual refresh.
3. Screen(s) built from `frontend.md` using `src/ui/` primitives + NativeWind
   theme tokens, in both dark and light themes, with the amount-first money UX and
   correct INR (lakh/crore) formatting.
4. Navigation wired with typed params; required gestures and haptics in place.
5. Loading, empty, error, and populated states all render correctly; all inputs
   validated; failures recover gracefully.
6. RNTL component test passes (empty + populated + interaction + a11y); whole Jest
   suite green; `tsc --noEmit`, ESLint, and Prettier clean.
7. Accessibility verified (VoiceOver labels, Dynamic Type, contrast) and
   reduce-motion / low-power respected; 60fps confirmed on the simulator.
8. If schema changed: migration generated + committed and seed still applies.
9. The feature was run and hand-verified on the iOS simulator.
10. A Maestro happy-path E2E flow exists in `maestro/` and passes.
11. Security invariants hold (SQLCipher on, key in Keychain behind Face ID, no
    secrets in source/logs, no forbidden xlsx, offline-only).
12. Work is committed with a clear message (git from commit #1; portable code so
    the future Android port is not blocked).
