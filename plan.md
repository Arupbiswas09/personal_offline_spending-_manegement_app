# Arth — Product Blueprint (plan.md)

> **Working title:** *Arth* (अर्थ — wealth / finance / meaning). Final name TBD by Arup.
> **Document role:** This is the master product plan and the contract for v1. It defines *what* we are building and *how we know it is done*.
> **Companion docs:** [`architecture.md`](./architecture.md) owns the full technical design (DDL, stack wiring, module APIs). [`frontend.md`](./frontend.md) owns the design system, screen specs, motion, and graphics direction. This document references both by name and never duplicates their detail.

---

## 1. Context & Vision

Arup wants a personal financial assistant that is genuinely *his* — not a generic SaaS budgeting app with ads, subscriptions, telemetry, and a cloud account he doesn't control. Existing apps are either feature-poor toys or privacy-hostile services that upload bank credentials. Arth is the opposite: a single-user, offline-only, premium-feeling iOS app that lives entirely on Arup's phone and treats his financial data as private property.

**The vision in one line:** *A beautiful, fast, private financial companion that knows Arup's money — every rupee earned, spent, owed, and saved — and helps him make better decisions, with zero servers and zero compromise on craft.*

Three pillars define the product:

| Pillar | What it means in practice |
|---|---|
| **Private by architecture** | No backend, no network calls for user data, no accounts. Data is encrypted at rest (SQLCipher) and gated behind Face ID. The only data that ever leaves the device is an explicitly-exported encrypted backup or a report Arup chooses to share. |
| **Premium & made-for-Arup** | Dark-first, glassy, 3D-accented UI. Animated count-up numbers, spring motion, haptics, a branded Face ID lock, a rotating 3D car on the car goal. It should feel like a flagship app built for one person. |
| **Correct & trustworthy** | Money is integer paise, never floats. Balances are derived, never mutated. Amortization, recurrence, and budget math are unit-tested to high coverage. Every screen has empty/loading/error states. It must never lose data and never show a wrong number. |

This is a real project Arup will use daily and build (with Claude) incrementally and test-first.

---

## 2. Goals & Non-Goals

### Goals (v1)
- A complete personal-finance system: income, expenses, accounts, transfers, categories, budgets, recurring bills, goals, loans/EMIs, analytics, search, export, and encrypted backup/restore.
- 100% offline. Works in airplane mode forever.
- iOS-first, signed locally with Arup's own Apple Developer certificate. Android kept *portable* but not shipped.
- Premium visual craft: 3D hero objects, Rive interactivity, Lottie micro-animations, Skia effects, 60fps.
- Correctness guaranteed by TDD on all business logic.

### Non-Goals (explicitly out of scope for v1)
- ❌ **No cloud / no backend / no servers.** No sync service, no remote DB, no analytics/telemetry.
- ❌ **No multi-user / no sharing / no family accounts.** Exactly one user: Arup.
- ❌ **No bank-API / Plaid / account-aggregator sync.** All data is entered manually or imported from a backup. (Bank linking is a possible *future* item, not v1.)
- ❌ **No live market data / no stock prices / no FX rates.** Investment accounts track balances Arup enters; INR only.
- ❌ **No Android release** (code stays portable; shipping is future).
- ❌ **No web app, no widgets, no Apple Watch app** in v1 (candidates for later).
- ❌ **No AI/LLM features** in v1 (insight cards are rule-based, computed locally).
- ❌ **No notifications beyond local** (bill/EMI reminders are local notifications only).

---

## 3. The User (Arup) & Core Jobs-To-Be-Done

**Who:** Arup — a working professional in India with a salaried job, freelance/side income, multiple bank/wallet accounts, one or more loans/EMIs, recurring subscriptions (AI tools, utilities, rent), and savings goals (e.g., a car).

**Context of use:** Mostly one-handed, on the move, several quick check-ins per day, plus a longer weekly/monthly review session. Sensitive data → opens behind Face ID.

### Core daily / weekly jobs-to-be-done

| When | Job | The app must make this… |
|---|---|---|
| Multiple times a day | "I just spent ₹240 on lunch — log it before I forget." | …a 3-tap, sub-5-second amount-first entry. |
| Monthly | "My salary hit my account — record it." | …automatic via a recurring rule, or one tap to confirm. |
| Anytime | "How much money do I actually have right now?" | …a single glance at net worth + per-account balances. |
| Weekly | "Where did my money go this week?" | …an instant category donut + top merchants + deltas. |
| Monthly | "Am I within budget? Did I overspend on food?" | …progress rings + over-budget alerts. |
| Monthly | "Am I on track for the car? When can I afford it?" | …goal progress + on-track/behind + contribution. |
| When taking/paying a loan | "What's my EMI, and what if I prepay ₹1L?" | …auto amortization + prepayment simulation. |
| Quarterly / tax time | "Export my income & expenses for this period." | …PDF/CSV export + iOS share sheet. |
| Phone upgrade / safety | "Back up everything so I never lose it." | …one encrypted backup file to iCloud Drive / Files. |

If these jobs aren't fast, correct, and pleasant, the app has failed regardless of feature count.

---

## 4. Full Feature Specification (A–N)

> **Format:** Each feature gives *what it does*, *key flows*, *smart behaviors*, and *acceptance criteria* in Given/When/Then form. Acceptance criteria are the bug/edge-case contract. Screen-level visual specs live in [`frontend.md`](./frontend.md); data shapes live in [`architecture.md`](./architecture.md).

### Global invariants (apply to every feature)
- **AC-G1** — Given any monetary value, When stored, Then it is an integer count of paise; floats never touch money. (Display via `Intl.NumberFormat('en-IN', {currency:'INR'})`, lakh/crore grouping.)
- **AC-G2** — Given any date, When stored, Then it is a unix-ms integer; all "today/this month" logic is timezone-safe via `src/lib/date.ts` (device local zone).
- **AC-G3** — Given any list/screen, When it has no data / is loading / hits an error, Then a dedicated empty / skeleton / error state is shown (never a blank screen or crash).
- **AC-G4** — Given any input form, When the user submits invalid data (empty required field, ₹0 or negative amount, future date where disallowed), Then submission is blocked with an inline, accessible error message.
- **AC-G5** — Given the device is in airplane mode, When using *any* feature, Then it works identically (no network dependency).
- **AC-G6** — Given a destructive action (delete, restore, archive), When invoked, Then the user confirms first and (where feasible) can undo via a toast.

---

### A. Onboarding + Face ID Lock + First Account + Preset Seed

**What it does:** First-run flow that personalizes the app, enables security, creates at least one account, and seeds preset categories.

**Key flows:**
1. Welcome → personalize (name "Arup", optional avatar, theme: dark/light/system).
2. Enable Face ID (+ mandatory PIN fallback). The SQLCipher key is randomly generated and stored in Keychain via `expo-secure-store`, gated by biometrics.
3. Create first account(s): name, type (bank/cash/wallet/card/investment), opening balance, icon, color.
4. Seed preset categories (grocery, food/dining, fuel, AI tools/subscriptions, salon, rent, utilities, shopping, health, travel, EMI, etc.).
5. Land on dashboard with a "Good evening, Arup" hero.

**Smart behaviors:** Skippable avatar; presets are editable later; if Face ID hardware is unavailable, fall back to PIN-only gracefully; onboarding state persisted in MMKV so a crash mid-onboarding resumes.

**Acceptance criteria:**
- **AC-A1** — Given a fresh install, When the app launches, Then onboarding is shown exactly once; subsequent launches go straight to the lock screen.
- **AC-A2** — Given onboarding completes, When the DB is created, Then a random encryption key exists in Keychain (never hardcoded, never in JS bundle) and presets + at least one account exist.
- **AC-A3** — Given the user enables Face ID, When biometric enrollment is missing/denied, Then a PIN fallback is required before finishing (app is never left unlocked).
- **AC-A4** — Given the app is backgrounded then foregrounded, When it returns, Then a Face ID / PIN unlock is required (configurable grace period in Settings; default lock-immediately).
- **AC-A5** — Given onboarding is interrupted (force-quit), When relaunched, Then it resumes at the last incomplete step with no partial/corrupt DB.

---

### B. Income (Earnings)

**What it does:** Record earnings from job salary, freelancing, and other sources, into an account, optionally as a recurring rule.

**Key flows:** Add income → amount → source (income category and/or tag: "Salary", "Freelance", "Other") → account → optional note/merchant/date → optionally "make recurring" (e.g., monthly salary). Income transactions are `transactions.type='income'`.

**Smart behaviors:** Source captured both as income-kind category *and* a tag for flexible analytics; "make this recurring" jumps straight into a prefilled recurring rule (Feature F); suggest the most-used income account.

**Acceptance criteria:**
- **AC-B1** — Given an income entry, When saved, Then the target account balance increases by exactly the entered paise.
- **AC-B2** — Given monthly salary set as recurring with auto-post, When the run date arrives, Then an income transaction is posted automatically and reflected in balances/analytics (see F).
- **AC-B3** — Given income with a "Freelance" source, When viewing income analytics, Then it is attributable to that source/tag distinctly from salary.
- **AC-B4** — Given amount is empty or ≤ 0, When saving, Then save is blocked (AC-G4).

---

### C. Expenses

**What it does:** Fast amount-first expense capture with rich metadata; edit/delete via swipe.

**Key flows:**
1. Tap FAB / long-press tab → **AmountKeypad** opens (amount-first, big tabular numerals, animated).
2. Enter amount → pick category → account → optional note, merchant, date (default now), receipt photo, tags.
3. Save → haptic + Lottie success tick → balance updates live.
4. In the transaction list: swipe-left to delete (with undo), swipe-right to edit; long-press for quick actions.

**Smart behaviors:** Amount-first keypad with on-keypad math (`240+60`); merchant autocomplete from history; smart category suggestion based on recent/merchant; receipt photo stored locally as attachment (uri); default date = now but quick chips for "yesterday"; long-press tab bar for instant quick-add.

**Acceptance criteria:**
- **AC-C1** — Given the keypad, When the user types an expression like `240+60`, Then the amount resolves to ₹300.00 (30000 paise) and stores as integer paise.
- **AC-C2** — Given an expense is saved, When viewing the account, Then the balance decreases by exactly the entered paise and the txn appears at the top of the list immediately (live query).
- **AC-C3** — Given a swipe-to-delete, When confirmed, Then the txn is removed and balances recompute; an undo toast restores it within the timeout.
- **AC-C4** — Given an expense with a receipt photo, When saved, Then an `attachments` row links the local uri and the photo is viewable from the txn detail.
- **AC-C5** — Given an edit changes the amount/account/date, When saved, Then all affected balances and analytics recompute correctly (no double counting).
- **AC-C6** — Given a tag is attached, When filtering by that tag, Then the expense appears (many-to-many via `transaction_tags`).

---

### D. Accounts & Balances

**What it does:** Manage multiple accounts, move money between them (transfers), show live per-account balances and total net worth.

**Key flows:** Accounts list (balances live) → add/edit/archive account → transfer flow (from → to → amount, creates a `type='transfer'` txn with `to_account_id`). Net worth = sum of all non-archived account balances.

**Smart behaviors:** Balances are **derived** (`opening_balance + SUM(signed txns)`), never a stored mutable field; archived accounts retained for history but excluded from net worth; transfers are a single transaction affecting both accounts (no double entry the user has to reconcile).

**Acceptance criteria:**
- **AC-D1** — Given an account with opening balance and N transactions, When displayed, Then balance = opening_balance + Σ(income − expense ± transfers) computed via SQL, matching to the paise.
- **AC-D2** — Given a transfer of ₹X from A to B, When saved, Then A decreases by X, B increases by X, and net worth is unchanged.
- **AC-D3** — Given an account is archived, When viewing net worth, Then its balance is excluded but its historical transactions remain intact and visible in history.
- **AC-D4** — Given a transfer where from == to, When saving, Then it is blocked with a validation error.
- **AC-D5** — Given an investment-type account, When its balance is set/updated, Then it contributes to net worth (no live market pricing; manual value only).

---

### E. Categories

**What it does:** Preset + custom categories for expenses and income, with icon/color, optional parent (sub-categories), default budget, and rollover toggle.

**Key flows:** Manage categories → add custom (name, kind, icon, color, optional parent, optional default budget, rollover on/off) → archive (not hard-delete if referenced). Presets seeded at onboarding and marked `is_preset`.

**Smart behaviors:** Sub-categories roll up to parent in analytics; archiving a category in use reassigns nothing but hides it from pickers while preserving historical attribution; `default_budget` seeds new monthly budgets (Feature G).

**Acceptance criteria:**
- **AC-E1** — Given a custom category, When created, Then it appears in the relevant (expense/income) picker with its icon/color.
- **AC-E2** — Given a category referenced by transactions, When the user tries to delete it, Then it is archived (soft) instead of breaking historical data; analytics still attribute past txns to it.
- **AC-E3** — Given a category with a parent, When viewing analytics, Then its spend rolls up into the parent total while remaining drill-downable.
- **AC-E4** — Given a category with `default_budget` set, When a new month begins, Then that month's budget is seeded from the default (see G).

---

### F. Recurring Transactions & Bills

**What it does:** Schedule repeating income/expenses (salary, rent, subscriptions, EMIs), with reminders and an upcoming view; auto-post or confirm.

**Key flows:** Create rule (type, amount, account, category, frequency [daily/weekly/monthly/yearly], interval, day_of_month/weekday, start/end date, auto_post, remind) → "Upcoming" list shows next runs → on `next_run_at` the recurrence engine either auto-posts a transaction or fires a local-notification reminder to confirm.

**Smart behaviors:** Recurrence math centralized in `src/lib/recurrence.ts` (heavily tested); month-end safety (day_of_month=31 → clamps to last day of shorter months); catches up missed runs after the app was closed; reminders are local notifications only; "skip this occurrence" supported.

**Acceptance criteria:**
- **AC-F1** — Given a monthly rule with day_of_month=31, When the month is February, Then `next_run_at` clamps to Feb 28/29 (no skipped or invalid date).
- **AC-F2** — Given auto_post is on and the app was closed across a due date, When reopened, Then the engine posts the missed occurrence(s) exactly once each (idempotent, via `last_run_at`/`recurring_id`) — never duplicated.
- **AC-F3** — Given remind is on, When the due date arrives, Then a local notification fires; tapping it deep-links to confirm-and-post.
- **AC-F4** — Given a rule with an end_date in the past, When evaluated, Then no further occurrences are generated.
- **AC-F5** — Given a posted recurring txn, When viewing the txn, Then it carries `recurring_id` linking it to its rule.

---

### G. Budgets / Envelopes

**What it does:** Per-category monthly spending limits with progress rings, over-budget alerts, and a monthly rollover toggle.

**Key flows:** Set a category's monthly limit (`budgets(category_id, month, limit_amount, rollover_in)`) → dashboard/budget screen shows progress ring (spent vs limit) → over-budget triggers a visual alert; rollover-enabled categories carry leftover/overspend into next month.

**Smart behaviors:** Budget math in `src/lib/budget.ts` (tested); `rollover_in` = previous month's (limit − spent) when `rollover_enabled`; new month auto-seeds from `categories.default_budget`; effective budget = `limit_amount + rollover_in`; sub-category spend counts toward the relevant budget.

**Acceptance criteria:**
- **AC-G(budget)1** — Given a category budget of ₹5,000 and spend of ₹4,200, When viewed, Then the ring shows 84% and ₹800 remaining.
- **AC-G(budget)2** — Given rollover is enabled and last month had ₹800 unspent, When this month seeds, Then `rollover_in = +₹800` and effective budget = limit + ₹800.
- **AC-G(budget)3** — Given rollover is enabled and last month overspent by ₹300, When this month seeds, Then `rollover_in = −₹300` reduces the effective budget.
- **AC-G(budget)4** — Given spend exceeds the effective budget, When viewed, Then an over-budget alert state is shown (color + label), not a silent overflow.
- **AC-G(budget)5** — Given a brand-new month with no explicit budget, When `default_budget` exists, Then the month is seeded from it automatically.

---

### H. Goals

**What it does:** Savings goals with target amount + date, auto monthly-contribution suggestion, on-track/behind tracking, manual/auto contributions, and "sweep leftover income." Car goals get make/model/price/variant + image + brand logo + optional rotating 3D GLB.

**Key flows:** Create goal (name, kind [car/home/travel/gadget/emergency/custom], target, optional date, image, logo, optional GLB model, color, priority) → app suggests `monthly_contribution` from (target − saved) / months remaining → contribute (manual, auto via recurring, or sweep) → progress + on-track/behind + confetti Lottie on achievement.

**Smart behaviors:** Suggested contribution recomputes as target_date nears; on-track = projected savings ≥ target by date; "sweep" moves end-of-month leftover income into the goal; car goal renders Draco-compressed GLB (rotating 3D car) that lazy-loads and is disabled on low-power/reduce-motion (static image fallback); confetti on `status='achieved'`.

**Acceptance criteria:**
- **AC-H1** — Given target ₹12,00,000, ₹2,00,000 saved, and 10 months to target_date, When viewed, Then suggested monthly contribution = ₹1,00,000.
- **AC-H2** — Given contributions total ≥ target, When the threshold is crossed, Then status auto-flips to `achieved` and a confetti animation plays once.
- **AC-H3** — Given projected (current + planned contributions × months left) < target, When viewed, Then the goal is flagged "behind" with the shortfall.
- **AC-H4** — Given a car goal with a GLB model, When the device is in low-power mode or reduce-motion is on, Then the 3D scene is skipped and the static image/logo is shown (no jank, no crash).
- **AC-H5** — Given a manual contribution linked to a real transaction, When recorded, Then a `goal_contributions` row references it and the source is correct (manual/auto/sweep).
- **AC-H6** — Given "sweep leftover income" is enabled, When the month ends with positive leftover, Then a sweep contribution is created (source='sweep') up to the configured amount.

---

### I. EMIs / Loans

**What it does:** Add a loan, auto-compute EMI and the full amortization schedule (principal vs interest, outstanding, months left) for reducing or flat method, and simulate prepayment / part-payment (interest saved, tenure reduced).

**Key flows:** Add loan (name, lender, principal, annual_rate, tenure_months, method [reducing/flat], start_date, emi_day, optional account, image, logo) → app computes `emi_amount` and generates `loan_schedule` (one row per installment: principal_part, interest_part, emi_amount, outstanding_after, status) → mark installment paid (optionally links a txn) → run prepayment simulation → see interest saved + new tenure.

**Smart behaviors:** All math in `src/lib/amortization.ts` (highest-coverage tested module); reducing-balance and flat formulas both supported; prepayment recomputes the remaining schedule and reports interest saved + months reduced; paying an EMI can auto-create the linked expense txn on `emi_day`; loan tied to recurring reminders (F).

**Acceptance criteria:**
- **AC-I1** — Given principal ₹10,00,000, 9% annual, 60 months, reducing, When computed, Then EMI = standard reducing-balance EMI (verified against a known reference), and Σ(principal_part) over the schedule = principal exactly (paise-exact, last installment absorbs rounding).
- **AC-I2** — Given a flat-method loan, When computed, Then total interest = principal × rate × years and EMI = (principal + total interest)/tenure, with the schedule reflecting flat allocation.
- **AC-I3** — Given an outstanding loan, When the user simulates a ₹X prepayment at installment n, Then the result shows recalculated remaining schedule, total interest saved, and reduced tenure (or reduced EMI per chosen mode).
- **AC-I4** — Given each installment, When summed, Then `outstanding_after` decreases monotonically to exactly 0 at the final installment (no residual paise).
- **AC-I5** — Given an installment is marked paid with a linked account, When recorded, Then an expense txn is created from that account and `loan_schedule.transaction_id` links it.
- **AC-I6** — Given any installment is `prepaid`/`skipped`, When the schedule is recomputed, Then subsequent rows and outstanding values are consistent and re-derived (no stale rows).

---

### J. Analytics

**What it does:** A rich dashboard and breakdowns: net-worth trend, cashflow in/out, category donut, top merchants, calendar heatmap, monthly/weekly/daily breakdowns, month-over-month deltas, anomaly/unusual-spend insights, balance forecasting, and plain-language insight cards. Filterable by period/account/category.

**Key flows:** Dashboard (hero net worth + 3D coins/vault, this-month cashflow, category donut, top merchants, heatmap, insight cards) → tap any chart to drill down → switch period (day/week/month/custom) → filter by account/category.

**Smart behaviors:** All aggregation in `src/lib/analytics.ts` via SQL aggregates (`SUM amount GROUP BY category_id`, `strftime` month); insight cards are rule-based and offline (e.g., "You spent 38% more on Food this month than last"); anomaly detection flags txns far above category norm; balance forecast projects from recurring rules + trend; charts via Victory Native XL.

**Acceptance criteria:**
- **AC-J1** — Given transactions across categories, When the donut renders, Then each slice = SUM of that category's expenses for the period, and slices sum to total spend (within paise rounding for display).
- **AC-J2** — Given this month and last month spend, When an insight card renders a delta, Then the percentage and direction (↑/↓) are mathematically correct.
- **AC-J3** — Given a txn that is ≥ 3× the category's recent average, When analytics runs, Then it surfaces as an "unusual spend" insight.
- **AC-J4** — Given a filter (account=Bank, category=Food, period=this week), When applied, Then every chart and total respects the filter consistently.
- **AC-J5** — Given the calendar heatmap, When a day has spend, Then its intensity maps to that day's total and tapping it lists that day's txns.
- **AC-J6** — Given no data in a period, When analytics renders, Then a clear empty state appears (no NaN, no divide-by-zero, no broken chart).

---

### K. Search & Filter

**What it does:** Search/filter transactions by amount range, date range, category, account, tag, and free text (note/merchant); save filter presets.

**Key flows:** Open search → combine filters (amount min/max, date range, category, account, tag, text) → results update live → save the current filter as a named preset (stored in MMKV / `filters.store.ts`) → re-apply later.

**Smart behaviors:** Filters compose (AND semantics) and drive analytics too; saved presets are one-tap; text search matches note + merchant; debounced live results over FlashList.

**Acceptance criteria:**
- **AC-K1** — Given an amount range ₹100–₹500, When applied, Then only txns with amount in [10000, 50000] paise show.
- **AC-K2** — Given a text query "uber", When applied, Then txns whose note or merchant contains "uber" (case-insensitive) show.
- **AC-K3** — Given multiple filters, When combined, Then results satisfy ALL filters simultaneously.
- **AC-K4** — Given a saved preset, When re-applied later, Then it restores the exact filter set.
- **AC-K5** — Given filters that match nothing, When applied, Then an empty state with "clear filters" is shown.

---

### L. Export

**What it does:** Export a period/selection as PDF report and CSV (optional XLSX); share via the iOS share sheet.

**Key flows:** Pick scope (period or current filtered selection) → choose format (PDF / CSV / optional XLSX) → generate → iOS share sheet (`expo-sharing`) → save to Files / AirDrop / Mail.

**Smart behaviors:** PDF via `expo-print` (branded, formatted INR, includes totals + category breakdown); CSV via `papaparse`; XLSX *only* via SheetJS loaded **from CDN** (frozen 0.18.5; **never** `npm install xlsx` — CVE-2023-30533); money formatted with Indian grouping; dates localized.

**Acceptance criteria:**
- **AC-L1** — Given a period selection, When exporting CSV, Then every txn row has correct amount (formatted from integer paise), date, category, account, and note, and reopening the CSV parses cleanly.
- **AC-L2** — Given a PDF export, When generated, Then it includes a header, the period, per-category totals, and a grand total matching analytics to the paise.
- **AC-L3** — Given XLSX export, When invoked, Then SheetJS is loaded from CDN (build never bundles the npm `xlsx`), and the file opens in Numbers/Excel.
- **AC-L4** — Given any export, When complete, Then the iOS share sheet presents the file; cancelling leaves no orphaned temp file.

---

### M. Backup & Restore

**What it does:** Encrypted local full-DB backup (snapshot + attachments manifest), AES-encrypted with a passphrase-derived key; export to Files/iCloud Drive/AirDrop; import to restore on a new phone. 100% offline.

**Key flows:** Backup → enter/confirm passphrase → app produces a single encrypted backup file (DB snapshot + attachments manifest/payload) → share to Files/iCloud/AirDrop. Restore → pick backup file → enter passphrase → decrypt → validate → replace/merge local DB → re-link attachments.

**Smart behaviors:** Crypto in `src/lib/backup.ts` (tested round-trip); key derived from passphrase (KDF), independent of the device Keychain key so it's portable across phones; integrity check (version + checksum) before applying; restore is transactional (all-or-nothing — never half-restored); wrong passphrase fails cleanly.

**Acceptance criteria:**
- **AC-M1** — Given a backup is created and immediately restored on a clean install, When complete, Then the restored DB is byte-equivalent in data (all accounts, txns, goals, loans, schedules, contributions, budgets, attachments) — a full round-trip is loss-free.
- **AC-M2** — Given a backup file, When opened without the correct passphrase, Then decryption fails with a clear error and no data is exposed or partially written.
- **AC-M3** — Given a corrupted/truncated backup file, When imported, Then validation rejects it before any DB mutation (existing data untouched).
- **AC-M4** — Given a restore is in progress and the app is interrupted, When relaunched, Then either the prior DB or the fully-restored DB is present — never a partial state.
- **AC-M5** — Given attachments (receipt photos), When restored, Then their uris are re-linked and images are viewable.

---

### N. Settings

**What it does:** Theme (dark/light/system), currency display, Face ID toggle + lock grace period, manage categories/accounts, data management (backup/restore/export, danger zone), and about.

**Key flows:** Settings list → toggle theme → toggle Face ID / set auto-lock timing → manage categories & accounts (deep-link to E/D) → data management (backup/restore/export, "erase all data" with double confirm) → about (version, licenses, "made for Arup").

**Smart behaviors:** Theme persists in MMKV and respects system; reduce-motion respected app-wide (disables 3D/heavy motion); "erase all data" requires typed confirmation and wipes DB + Keychain key.

**Acceptance criteria:**
- **AC-N1** — Given theme = system, When the OS appearance changes, Then the app follows it live.
- **AC-N2** — Given Face ID is toggled off, When the app is reopened, Then PIN is still required (security never fully disabled while data exists).
- **AC-N3** — Given "erase all data" is confirmed (typed), When executed, Then the encrypted DB and Keychain key are destroyed and the app returns to onboarding.
- **AC-N4** — Given reduce-motion is on (OS or app setting), When using the app, Then 3D/heavy animations are disabled and replaced by static/cheap alternatives.

---

## 5. Data Model Overview

> Full DDL, indexes, constraints, and the SQLCipher/Drizzle wiring are owned by [`architecture.md`](./architecture.md). This is the high-level entity map only.

**Conventions:** all ids = uuid text; timestamps = unix-ms integer; **money = integer paise**; balances are **derived** (never stored mutable); analytics via SQL aggregates.

| Entity | Purpose | Key relationships |
|---|---|---|
| `accounts` | Money containers (bank/cash/wallet/card/investment) | 1 → many `transactions` |
| `categories` | Expense/income classification (preset + custom, hierarchical) | self-ref `parent_id`; → `budgets`, `transactions` |
| `transactions` | Income / expense / transfer ledger entries | → `account_id`, `to_account_id` (transfer), `category_id`, `recurring_id`; ← `transaction_tags`, `attachments` |
| `tags` + `transaction_tags` | Free-form labels, many-to-many on transactions | M:N `transactions` ↔ `tags` |
| `recurring_rules` | Scheduled repeating transactions/bills | → posts `transactions` (via `recurring_id`) |
| `budgets` | Per-category monthly limits + rollover | → `category_id`; seeded by `categories.default_budget` |
| `goals` | Savings targets (incl. car w/ image/logo/GLB) | 1 → many `goal_contributions` |
| `goal_contributions` | Money put toward a goal (manual/auto/sweep) | → `goal_id`, optional `transaction_id` |
| `loans` | Loan/EMI definitions (reducing/flat) | 1 → many `loan_schedule` |
| `loan_schedule` | Per-installment amortization rows | → `loan_id`, optional `transaction_id` |
| `attachments` | Receipt photos / files | → `transaction_id` |

**Derived/computed (not stored):** account balances, net worth, all analytics aggregations, suggested goal contribution, loan EMI is computed-on-create and persisted as `emi_amount` while the full schedule lives in `loan_schedule`.

**Indexes (see architecture.md):** `transactions(occurred_at)`, `transactions(category_id)`, `transactions(account_id)`, `loan_schedule(loan_id)`, `goal_contributions(goal_id)`.

---

## 6. Roadmap / Phases

> Follows the canonical **BUILD ORDER**. Test-first and incremental: **each phase is verified by running on the iOS simulator before moving on.** "Verify" below is the gate to the next phase.

| Phase | Deliverable | How we verify (gate) |
|---|---|---|
| **0 — Scaffold** | Expo SDK 56 (TS strict, New Arch), ESLint/Prettier, Jest/RNTL, NativeWind, theme tokens, full folder skeleton, git from commit #1. | App boots on iOS simulator; lint + a trivial test pass; folder structure matches spec. |
| **1 — DB layer** | Drizzle schema + client w/ SQLCipher key in Keychain + migrations + preset seed; `money.ts` + `date.ts`. | Unit tests on money util + queries pass; encrypted DB opens via Keychain key; presets seed; live query re-renders on change. |
| **2 — Shell + Security + Onboarding** | Design-system primitives (`ui/`), native bottom tabs + native-stack navigation, branded Face ID lock, onboarding (incl. first account + theme). | Onboarding runs once; Face ID/PIN lock works on simulator; tabs/stacks navigate; matches `frontend.md`. |
| **3 — Accounts + Transactions** | Accounts CRUD + transfers + live balances + net worth; amount-first keypad add/edit/list with swipe. | Tests: integer-paise math + derived balances + transfers. On device: add/edit/delete updates balances live. |
| **4 — Categories + Budgets + Recurring** | Categories (preset+custom), monthly budgets w/ rollover, recurrence engine + reminders + upcoming view. | Tests: recurrence (month-end clamp, catch-up idempotency), budget rollover. On device: scheduled txns post; budget rings update. |
| **5 — Goals + Loans/EMIs** | Goals (image/logo/3D car) + contributions/sweep; loans w/ amortization + prepayment simulation. | High-coverage tests on `amortization.ts` (reducing/flat, prepayment, paise-exact). On device: car GLB renders + low-power fallback. |
| **6 — Analytics** | Dashboard (net-worth trend, cashflow, donut, top merchants, heatmap), breakdowns, deltas, anomaly insights, forecast. | Tests on `analytics.ts` aggregations + deltas. On device: charts render at 60fps; filters consistent across charts. |
| **7 — Search + Export + Backup/Restore** | Composable search/filter + saved presets; PDF/CSV (optional XLSX); encrypted backup + restore. | Tests: filter composition, encryption round-trip, export correctness. On device: lossless backup→restore on clean install. |
| **8 — Polish** | 3D/Rive/Lottie, haptics, gesture nav, accessibility, performance pass, Maestro E2E. | Maestro flows pass; VoiceOver/Dynamic Type/reduce-motion verified; 60fps under realistic data; no jank. |

---

## 7. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Performance** | 60fps interactions and scrolling under realistic data volume (thousands of txns). New Architecture (Fabric/Hermes), memoized FlashList/legend-list, Skia for custom drawing, Reanimated worklets off the JS thread. Cold start to lock screen < ~2s. 3D/Rive lazy-loaded. |
| **Security** | Encrypted at rest (SQLCipher); encryption key random-generated, stored in iOS Keychain via `expo-secure-store`, gated by Face ID; PIN fallback. Backups AES-encrypted with passphrase-derived key. No telemetry. Keys never hardcoded / never in the JS bundle. |
| **Offline** | Zero network calls for user data. Fully functional in airplane mode. The only egress is user-initiated export/backup/share. |
| **Accessibility** | Dynamic Type, VoiceOver labels on all interactive/data elements, sufficient color contrast (both themes), reduce-motion honored (disables 3D/heavy motion), large tap targets, accessible error messaging. |
| **Robustness** | Input validation everywhere; integer-paise money correctness; timezone-safe dates; empty/loading/error states on every screen; idempotent recurring posts; transactional restore; confirm + undo on destructive actions. |
| **Quality / TDD** | TypeScript strict; high unit-test coverage on business logic (`money`, `amortization`, `recurrence`, `budget`, `analytics`, `backup`); component tests via RNTL; Maestro E2E for core flows. |
| **Portability** | iOS-first but code written portable; no iOS-only APIs without an abstraction; Android remains a future port with no schema/logic changes required. |

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Data loss** (device lost/broken, corrupt DB) | Catastrophic — it's the user's financial history | Encrypted local backup/restore (Feature M), tested lossless round-trip; transactional restore; gentle in-app nudges to back up periodically. |
| **Float/rounding money bugs** | Wrong balances erode trust instantly | **Integer paise everywhere**; single `money.ts` utility; high-coverage tests; last-installment rounding absorption in amortization. |
| **Amortization/recurrence math errors** | Wrong EMIs, duplicate/missing recurring posts | Centralized `amortization.ts` / `recurrence.ts` with reference-value tests; idempotent posting keyed on `recurring_id`/`last_run_at`; month-end clamping tests. |
| **3D / heavy graphics performance** | Jank, battery drain, crashes on thermals | GLB Draco-compressed (<1–2MB), lazy-loaded, disabled on low-power/reduce-motion with static fallback; Skia/Reanimated off-JS-thread; profile before shipping each animated screen. |
| **Scope creep** (this is a big v1) | Never ships | Phased TDD build order; each phase gated by a working simulator demo; non-goals enforced; defer detail to `architecture.md`/`frontend.md`. |
| **Encryption key loss** (forgotten passphrase / Keychain wipe) | Permanent lockout of data | Keychain key gated by biometrics with PIN fallback; backup uses a *separate* passphrase-derived key (portable); clear UX warning that the backup passphrase is unrecoverable. |
| **XLSX supply-chain CVE** | Vulnerable dependency | Never `npm install xlsx`; SheetJS frozen 0.18.5 loaded from CDN only, isolated behind the export module. |
| **Stack churn** (Expo 56 / New Arch / Reanimated v4 / worklets move) | Build breakage | Pin the *exact* verified versions in the spec; `react-native-worklets/plugin` babel config; verify each phase on-device before advancing. |
| **Timezone / DST date bugs** | "This month" totals wrong at boundaries | unix-ms storage + single `date.ts` util; boundary tests around month/DST edges. |

---

## 9. Success Criteria — Definition of Done (v1)

v1 is "done" when **all** of the following hold:

- [ ] Every feature **A through N** is implemented and meets its acceptance criteria (Section 4), including global invariants AC-G1–AC-G6.
- [ ] All money is integer paise; balances and net worth are derived and paise-exact across accounts, transfers, edits, and deletes.
- [ ] Recurring posting is idempotent (no duplicates, no misses) including app-closed catch-up and month-end clamping.
- [ ] Amortization (reducing + flat) and prepayment simulation match reference values to the paise; schedules close to exactly 0 outstanding.
- [ ] Budgets (incl. rollover, default seeding, over-budget alerts) compute correctly.
- [ ] Analytics totals reconcile with the ledger; insight cards, deltas, anomaly flags, and heatmap are correct; no NaN/empty-state failures.
- [ ] Search/filter composes correctly; saved presets restore exactly.
- [ ] PDF/CSV (and optional CDN-only XLSX) exports are correct and shareable via iOS share sheet.
- [ ] Encrypted backup → restore on a clean install is **100% lossless** (including attachments); wrong passphrase and corrupt files fail safely.
- [ ] Security: SQLCipher on, random key in Keychain gated by Face ID, PIN fallback, lock on background; no hardcoded keys; no network egress of user data.
- [ ] Premium craft delivered: dark + light themes, animated count-up numbers, Lottie/Rive micro-interactions, the rotating 3D car goal, Skia effects — all with low-power/reduce-motion fallbacks.
- [ ] 60fps under realistic data; cold start fast; no dropped-frame jank on core flows.
- [ ] Accessibility: VoiceOver, Dynamic Type, contrast, reduce-motion all verified.
- [ ] TDD coverage: business-logic modules at high coverage; Maestro E2E passes for onboarding, add-expense, transfer, budget, goal, loan, export, backup/restore.
- [ ] Builds and runs from a **local** signed build on Arup's iPhone via his own Apple Developer certificate (no Expo cloud), fully offline.

---

## 10. Open Questions for Arup

1. **Final app name** — keep *Arth*, or another name? (Affects bundle id, branding, app icon, Rive/3D mascot.)
2. **App icon & mascot** — do you want a specific motif for the Face ID lock mascot and the 3D dashboard hero (coins/vault vs. something personal)?
3. **Starting accounts** — which real accounts/wallets/cards should onboarding pre-create for you, and their opening balances?
4. **Income sources** — exact labels you want as income categories/tags (e.g., "ATCON Salary", "Freelance — X", "Other")? Recurring salary date/amount to pre-seed?
5. **Existing loans/EMIs** — any current loans to enter (principal, rate, tenure, reducing/flat, EMI day) so amortization is real on day one?
6. **The car goal** — specific make/model/variant/price and target date? Do you want me to source/commission the Blender GLB now, or ship the static image first and add 3D in Phase 8?
7. **Preset categories** — is the listed preset set complete, or add/remove any (the spec lists grocery, food/dining, fuel, AI tools/subscriptions, salon, rent, utilities, shopping, health, travel, EMI)?
8. **Auto-lock grace period** — lock immediately on background, or allow a short grace (e.g., 30s) for quick app-switching?
9. **Backup cadence** — want periodic in-app reminders to back up, and a default target (iCloud Drive folder)?
10. **Notifications** — comfortable with local notifications for bill/EMI reminders, and any quiet hours?

---

*End of plan.md. For technical design see [`architecture.md`](./architecture.md); for design system, screens, motion, and graphics see [`frontend.md`](./frontend.md).*
