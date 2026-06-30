# CLAUDE.md — Arth

> Project guide auto-loaded each session. This is the **index + rules card**. For depth, see [plan.md](./plan.md), [architecture.md](./architecture.md), [frontend.md](./frontend.md), and [skill.md](./skill.md).

## What this is

**Arth** (working title) is a single-user, **offline-only**, **iOS-first** personal finance tracker built for one user: Arup. It tracks earnings (salary, freelancing, other income), daily spending, accounts/balances, budgets, goals, EMIs/loans, and rich analytics. Currency is **INR** with Indian (lakh/crore) digit grouping. No backend, no servers, no network calls for user data — everything lives in an encrypted on-device SQLite DB. Built and signed locally with Arup's own Apple Developer certs (`expo run:ios` / `eas build --local`). Android is a future port — write portable code.

## Locked stack (exact versions — do not drift)

- **Framework:** Expo SDK 56, React Native 0.85, React 19.2, **New Architecture** (Fabric, Hermes V1), TypeScript strict.
- **DB:** expo-sqlite + **Drizzle ORM 0.45.2**, **SQLCipher ON** (`useSQLCipher`), `enableChangeListener: true`. Random key in iOS Keychain via expo-secure-store, gated by Face ID. Upgrade path: op-sqlite (same schema) only if profiling demands.
- **KV cache:** react-native-mmkv 4.x (prefs/flags/UI state — **not** the DB).
- **Charts:** Victory Native XL 41.x (Skia + Reanimated + Gesture Handler).
- **Navigation:** React Navigation v7 + react-native-bottom-tabs (native UITabBar) + native-stack.
- **Animation/gesture:** Reanimated v4 (worklets in `react-native-worklets`; babel plugin `react-native-worklets/plugin`) + react-native-gesture-handler v2.
- **Biometrics/secure storage:** expo-local-authentication + expo-secure-store.
- **Export:** expo-print (PDF), papaparse (CSV), optional **SheetJS 0.18.5 from CDN only** (never npm), expo-sharing.
- **State:** Drizzle `useLiveQuery` (DB is source of truth) + **Zustand 5** for ephemeral UI state. No Redux, no TanStack Query.
- **Styling:** NativeWind v4 + react-native-reusables primitives (owned in `src/ui`). Lists via FlashList/legend-list.
- **Premium graphics:** Lottie (lottie-react-native), Rive (rive-react-native), 3D via @react-three/fiber + three + expo-gl + @react-three/drei (Draco-compressed GLB <1–2MB, lazy, reduce-motion aware), react-native-skia.
- **Testing:** Jest + React Native Testing Library (colocated `__tests__`), Maestro E2E.
- **Tooling:** ESLint + Prettier, path alias `@/*` → `src/*`, git from commit #1.

## GOLDEN RULES (non-negotiable)

1. **Offline-only.** No network calls for user data, ever. No backend, no telemetry, no remote fetch.
2. **Money is INTEGER PAISE.** Never float/double. 1 rupee = 100 paise. All parse/format/round/arithmetic goes through `@/lib/money`.
3. **Dates are unix-ms integers** and **timezone-safe**. Always use `@/lib/date` — never raw `Date` math.
4. **DB is the single source of truth.** Read via Drizzle `useLiveQuery` so UI auto-re-renders on change. Balances and analytics are **derived via SQL** (opening_balance + SUM), never stored mutable.
5. **Encryption always on.** SQLCipher with a **random** key in the Keychain (expo-secure-store), Face ID gated. **Never hardcode a key.** Backups are AES-encrypted with a passphrase-derived key.
6. **New Architecture only.** Fabric + Hermes V1; no Paper/legacy bridge assumptions.
7. **TDD — write the failing test FIRST.** High coverage required on business logic: money, amortization, recurrence, budget rollover, analytics aggregations, backup encryption.
8. **Every screen needs loading / empty / error states.** No exceptions.
9. **Accessibility required.** Dynamic Type, VoiceOver labels, sufficient contrast, reduce-motion (disables 3D/heavy motion).
10. **Never `npm install xlsx`** (frozen 0.18.5, CVE-2023-30533). XLSX comes from CDN only.
11. **Use NativeWind theme tokens** — never hardcoded colors/hex in components.
12. **Import via `@/` alias** — no deep relative `../../..` paths.

## Folder structure (condensed)

```
src/
  app/          providers (theme, db, gesture-root, safe-area) + root navigator
  navigation/   RootNavigator, native BottomTabs, feature stacks, nav types
  features/<feature>/   screens/ components/ hooks/ queries.ts <feature>.types.ts __tests__/
    onboarding, security, dashboard, accounts, transactions, categories,
    recurring, budgets, goals, loans, analytics, search, export, backup, settings
  db/           schema.ts, client.ts (SQLCipher + key lifecycle), migrations/, seed.ts, index.ts
  ui/           design-system primitives (Text, Button, Card, Sheet, Input, AmountKeypad, ProgressRing, Tag, EmptyState…)
  graphics/     lottie/ rive/ three/ (GLB loaders + Scenes) skia/
  theme/        tokens.ts, colors.ts, typography.ts, ThemeProvider, useTheme
  lib/          money.ts date.ts amortization.ts recurrence.ts budget.ts analytics.ts csv.ts pdf.ts backup.ts id.ts validation.ts
  store/        zustand: ui.store.ts, filters.store.ts
  hooks/        shared cross-feature hooks
  constants/    preset categories, icon sets
  assets/       fonts, lottie, rive, glb, images, brand
Root: drizzle.config.ts, tailwind.config.js, babel.config.js, metro.config.js,
      app.config.ts, tsconfig.json (@/* → src/*), jest config, .eslintrc, .prettierrc, maestro/
```

## Commands

```bash
npm install                  # install deps
npm run ios                  # expo run:ios — build + run on iOS simulator (verify each step)
npm test                     # jest (unit/component)
npm run test:watch           # jest --watch
npm run lint                 # eslint
npm run typecheck            # tsc --noEmit (strict)
npm run db:generate          # drizzle-kit generate (new migration from schema)
npm run db:migrate           # apply migrations
npm run e2e                  # maestro test maestro/
```

## Conventions

- **Naming:** Components `PascalCase.tsx`; hooks `useX.ts`; libs `camelCase.ts`; tests `*.test.ts(x)`.
- **Colocation:** tests live in `__tests__/` next to the code they cover.
- **Feature module layout:** `features/<feature>/` = `screens/`, `components/`, `hooks/`, `queries.ts` (Drizzle), `<feature>.types.ts`, `__tests__/`. Keep feature code inside its module; cross-feature shared code goes in `lib/`, `ui/`, `hooks/`, `store/`.
- **Styling:** NativeWind classes referencing theme tokens. Reuse `src/ui` primitives before writing new components.
- **Tests required:** business logic in `lib/` and feature `queries.ts` must have failing-test-first coverage before implementation.
- **Money/dates/ids/validation:** always through the `@/lib` utilities — never inline.

## Adding a feature

Follow **[skill.md](./skill.md)** — the step-by-step recipe for scaffolding a feature module (schema → migration → query → test-first logic → screen with loading/empty/error → navigation → tests). Respect the **build order** in [plan.md](./plan.md): each step is verified on the iOS simulator before moving on.

## Pointers

- **[plan.md](./plan.md)** — roadmap, TDD build order (steps 0–8), milestones.
- **[architecture.md](./architecture.md)** — full DDL (owns the data model), DB/encryption/key lifecycle, derived-balance & analytics SQL.
- **[frontend.md](./frontend.md)** — art direction, theme tokens, navigation, design system, graphics (Lottie/Rive/3D/Skia), accessibility & motion specs.
