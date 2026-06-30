# frontend.md — Design System & Premium Visual Spec

> **Project:** Arth (working title) — Personal finance tracker for Arup. iOS-first, offline-only, Expo SDK 56 / RN 0.85 / React 19.2, New Architecture.
> **This document owns:** art direction, design tokens, motion language, component inventory, navigation map, screen-by-screen UX (features A–N), the premium graphics/3D pipeline, accessibility, iconography & haptics, and the Figma/Stitch design workflow.
> **Defers to:** `architecture.md` for the full DDL and query layer. Money is **integer paise** everywhere the UI parses/formats it — see `src/lib/money.ts`. Dates are **unix-ms** via `src/lib/date.ts`.

---

## 1. Art direction & brand

### 1.1 The vibe, precisely

Arth should feel like a **private, premium financial cockpit built for one person** — not a SaaS dashboard, not a bank app, not a startup template. The emotional target is *calm confidence with quiet luxury*: deep dark canvas, glassy floating cards, and one signature emerald→teal light that runs through the product like a thread of value. When Arup opens it in the evening, it greets him by name, the balance hero counts up with a spring, a faint 3D vault glints, and everything responds to touch with fluid motion and a soft haptic. It should look like something that costs money and was *made for him*.

Five pillars:

1. **Dark-first, near-black canvas.** The default and primary experience is dark. Backgrounds are deep charcoal (not pure black — pure black crushes depth and OLED smearing on scroll). Light theme ships and is fully first-class, but the brand identity lives in the dark.
2. **Signature gradient as the single accent.** Emerald→teal is *the* brand light. It appears on the primary CTA, the active tab indicator, progress rings, the balance hero glow, and positive deltas. Violet→indigo is the **alternate accent** used sparingly for goals/“aspirational” surfaces (goals, forecasts) so they feel distinct from day-to-day money. Restraint is the rule: gradient is a highlight, never a wallpaper.
3. **Glassmorphism + subtle depth.** Cards are elevated glass: a translucent surface over a blurred backdrop, a 1px top inner highlight, and a soft long shadow. Depth is layered (canvas → surface → card → sheet → modal), never flat. Skia draws the premium glass/gradient backings; we do not rely on a fragile blur-view stack for the hero.
4. **Expressive numerics.** Money is the hero typography. Large, tight, **tabular** numerals with the rupee symbol set slightly smaller and lighter. Balances and totals **count up** on mount and on change. Indian grouping (₹1,23,456) always. Positive/negative get semantic color + a directional chevron, never just a minus sign.
5. **Fluid, physical motion + haptics.** Everything springs. Sheets are draggable with rubber-banding. Tabs swipe. Rows swipe-to-reveal. Key money actions fire haptics. Motion is the brand’s “feel of quality,” and it respects reduce-motion.

### 1.2 Personality & tone

- **Persona:** a sharp, discreet private financial assistant. Warm but not chatty.
- **Greeting:** time-aware — “Good morning, Arup” / “Good afternoon, Arup” / “Good evening, Arup,” with avatar top-left.
- **Insight copy:** plain language, second person, specific. “You spent ₹4,200 more on dining this month than last.” Never scold; observe and suggest.
- **Empty states:** encouraging and useful — a Lottie illustration + one clear action. “No expenses yet. Tap the keypad to log your first.”
- **Numbers never lie:** we never round in a way that hides money; display rounding only at the formatting layer, arithmetic stays in paise.

---

## 2. Design tokens

All tokens live in `src/theme/tokens.ts`, `colors.ts`, `typography.ts` and are surfaced through `ThemeProvider` / `useTheme()`. They are mirrored into `tailwind.config.js` so NativeWind class names resolve to the exact same values. **Single source of truth = `src/theme`; Tailwind imports from it.**

### 2.1 Color — Dark theme (default)

| Token | Role | HEX | Notes |
|---|---|---|---|
| `bg.canvas` | App background (base layer) | `#0A0B0E` | Near-black charcoal, not `#000` |
| `bg.canvasElev` | Scroll backdrop behind cards | `#0E1014` | Subtle lift from canvas |
| `surface.1` | Card / sheet surface | `#15171C` | Base glass tint |
| `surface.2` | Raised card / selected row | `#1C1F26` | |
| `surface.3` | Modal / popover | `#23262F` | |
| `surface.glassTint` | Glass overlay fill | `rgba(28,31,38,0.62)` | Over blur |
| `surface.glassStroke` | Glass top inner highlight | `rgba(255,255,255,0.08)` | 1px inner top |
| `border.subtle` | Hairline divider | `rgba(255,255,255,0.06)` | |
| `border.strong` | Input / focus border | `rgba(255,255,255,0.14)` | |
| `text.primary` | Primary text & money | `#F4F6FA` | |
| `text.secondary` | Labels, captions | `#A9B0BD` | |
| `text.muted` | Hints, disabled, placeholders | `#6B7280` | |
| `text.inverse` | On-accent text | `#06120E` | On emerald CTA |
| `accent.from` | Primary gradient start (emerald) | `#10E6A0` | |
| `accent.mid` | Primary gradient mid | `#0FBF95` | |
| `accent.to` | Primary gradient end (teal) | `#0C8C8C` | |
| `accent.glow` | Hero/ring glow | `rgba(16,230,160,0.35)` | Skia blur glow |
| `accentAlt.from` | Alt gradient start (violet) | `#8B7BFF` | Goals/forecast |
| `accentAlt.to` | Alt gradient end (indigo) | `#5B5BF0` | |
| `semantic.income` | Income / positive | `#34D399` | |
| `semantic.expense` | Expense / negative | `#FB7185` | Rose, not harsh red |
| `semantic.warning` | Over-budget / due soon | `#FBBF24` | Amber |
| `semantic.positive` | On-track / saved | `#34D399` | Alias of income |
| `semantic.danger` | Destructive (delete) | `#EF4444` | |
| `semantic.info` | Neutral insight | `#60A5FA` | |

### 2.2 Color — Light theme

| Token | Role | HEX | Notes |
|---|---|---|---|
| `bg.canvas` | App background | `#F6F7F9` | Warm off-white |
| `bg.canvasElev` | Scroll backdrop | `#FFFFFF` | |
| `surface.1` | Card / sheet | `#FFFFFF` | |
| `surface.2` | Raised card | `#F1F3F6` | |
| `surface.3` | Modal / popover | `#FFFFFF` | + stronger shadow |
| `surface.glassTint` | Glass overlay fill | `rgba(255,255,255,0.66)` | |
| `surface.glassStroke` | Glass highlight | `rgba(255,255,255,0.9)` | |
| `border.subtle` | Divider | `rgba(10,11,14,0.07)` | |
| `border.strong` | Input border | `rgba(10,11,14,0.16)` | |
| `text.primary` | Primary text & money | `#0B0D12` | |
| `text.secondary` | Labels | `#4B5363` | |
| `text.muted` | Hints/disabled | `#9AA1AD` | |
| `text.inverse` | On-accent text | `#04130D` | |
| `accent.from` | Emerald start | `#0FB489` | Slightly deeper for AA on white |
| `accent.mid` | Emerald mid | `#0E9E86` | |
| `accent.to` | Teal end | `#0A7E80` | |
| `accentAlt.from` | Violet | `#6D5DF0` | |
| `accentAlt.to` | Indigo | `#4B4BD8` | |
| `semantic.income` | Income | `#0E9F6E` | |
| `semantic.expense` | Expense | `#E11D6B` | |
| `semantic.warning` | Warning | `#D97706` | |
| `semantic.danger` | Destructive | `#DC2626` | |
| `semantic.info` | Info | `#2563EB` | |

### 2.3 Category color palette (shared, theme-tuned)

Categories store a `color` (hex). Presets ship from `src/constants` with this palette; custom categories pick from it. Values are the dark-theme chips; light theme darkens each ~8% for AA on white.

| Category (preset) | Color | Category (preset) | Color |
|---|---|---|---|
| Grocery | `#22C55E` | Rent | `#F59E0B` |
| Food / Dining | `#FB7185` | Utilities | `#38BDF8` |
| Fuel / Petrol | `#F97316` | Shopping | `#E879F9` |
| AI tools / Subscriptions | `#8B7BFF` | Health | `#2DD4BF` |
| Salon / Grooming | `#F472B6` | Travel | `#06B6D4` |
| EMI / Loan | `#A78BFA` | Income — Salary | `#34D399` |
| Income — Freelance | `#10E6A0` | Income — Other | `#4ADE80` |

### 2.4 Typography

Suggested family: **“Geist”** or **“Inter”** for UI text, and **a tabular-friendly grotesk for money** — recommend shipping **“Geist”** (variable) with `font-variant-numeric: tabular-nums` enabled, plus the **mono** cut (“Geist Mono”) reserved exclusively for large money figures and amortization tables so digits never shift width during count-up. Fonts loaded locally via `expo-font` from `assets/fonts/` (no network).

| Token | Use | Size (pt) | Weight | Line-height | Tracking |
|---|---|---|---|---|---|
| `display.hero` | Balance hero / count-up | 48 | 700 | 52 | -1.5 |
| `display.lg` | Screen big number | 34 | 700 | 40 | -1.0 |
| `title.xl` | Screen title | 28 | 700 | 34 | -0.6 |
| `title.lg` | Section title | 22 | 600 | 28 | -0.4 |
| `title.md` | Card title | 18 | 600 | 24 | -0.2 |
| `body.lg` | Primary body | 16 | 400 | 24 | 0 |
| `body.md` | Default body | 15 | 400 | 22 | 0 |
| `label.md` | Labels, list secondary | 14 | 500 | 20 | 0 |
| `caption` | Captions, meta | 13 | 500 | 18 | 0.1 |
| `micro` | Tab labels, badges | 11 | 600 | 14 | 0.3 |
| `money.xl` | Large amounts (mono, tabular) | 40 | 700 | 44 | -1.0 |
| `money.lg` | Row amount (mono, tabular) | 18 | 600 | 24 | 0 |
| `money.md` | Inline amount (mono, tabular) | 15 | 600 | 20 | 0 |

**Money rule:** all money uses `tabular-nums`; rupee glyph rendered at 0.7× the digit size, weight 500, color `text.secondary`; sign expressed via color + chevron, not the literal `-`.

### 2.5 Spacing scale (4pt base)

| Token | px | Typical use |
|---|---|---|
| `space.0` | 0 | reset |
| `space.1` | 4 | icon/label gap |
| `space.2` | 8 | tight stacks |
| `space.3` | 12 | row inner padding |
| `space.4` | 16 | **default screen gutter / card padding** |
| `space.5` | 20 | card internal sections |
| `space.6` | 24 | between cards |
| `space.8` | 32 | section breaks |
| `space.10` | 40 | hero padding |
| `space.12` | 48 | empty-state vertical |
| `space.16` | 64 | large hero blocks |

### 2.6 Radius scale

| Token | px | Use |
|---|---|---|
| `radius.sm` | 8 | chips, tags, badges |
| `radius.md` | 12 | inputs, list rows, segmented control |
| `radius.lg` | 16 | buttons, small cards |
| `radius.xl` | 20 | standard cards |
| `radius.2xl` | 28 | **hero cards, sheets, modals (brand default)** |
| `radius.full` | 999 | FAB, avatars, pills, progress rings |

### 2.7 Elevation, shadow & glass

| Token | Layer | Shadow (iOS) | Glass blur | Stroke |
|---|---|---|---|---|
| `elev.0` | canvas | none | — | — |
| `elev.1` | resting card | `0 2 8 rgba(0,0,0,0.35)` | none | `border.subtle` |
| `elev.2` | glass card | `0 8 24 rgba(0,0,0,0.45)` | blur 18 (dark) / 24 (light) | top `glassStroke` 1px |
| `elev.3` | hero / floating | `0 16 40 rgba(0,0,0,0.55)` + `accent.glow` | blur 24 | top `glassStroke` 1px |
| `elev.4` | bottom sheet | `0 -12 40 rgba(0,0,0,0.5)` | blur 28 | top `glassStroke` |
| `elev.5` | modal / FAB | `0 12 32 rgba(0,0,0,0.5)` | blur 28 | — |

**Glass spec:** glass surfaces = blurred backdrop (system blur where available; Skia gradient fallback) + `surface.glassTint` fill + 1px top inner highlight (`glassStroke`) + the elevation shadow. The hero glass uses a Skia layer (radial `accent.glow` behind the number) rather than a stacked blur view, for 60fps on scroll.

### 2.8 NativeWind / Tailwind mapping

`tailwind.config.js` consumes `src/theme/tokens.ts` so classes match tokens 1:1:

```js
// tailwind.config.js (sketch — values pulled from src/theme/tokens.ts)
const t = require('./src/theme/tokens.cjs');
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: t.color.bg.canvas, surface: { 1: t.color.surface[1], 2: t.color.surface[2], 3: t.color.surface[3] },
        ink: { DEFAULT: t.color.text.primary, secondary: t.color.text.secondary, muted: t.color.text.muted },
        accent: { from: t.color.accent.from, mid: t.color.accent.mid, to: t.color.accent.to },
        income: t.color.semantic.income, expense: t.color.semantic.expense,
        warning: t.color.semantic.warning, danger: t.color.semantic.danger,
      },
      borderRadius: { sm:8, md:12, lg:16, xl:20, '2xl':28, full:9999 },
      spacing: { 1:4, 2:8, 3:12, 4:16, 5:20, 6:24, 8:32, 10:40, 12:48, 16:64 },
      fontFamily: { sans:['Geist'], mono:['GeistMono'] },
    },
  },
};
```

Theme switching is done via NativeWind `dark:` variants **plus** a runtime token object from `useTheme()` for values Skia/Reanimated need at JS runtime (gradients, glow). Dark/light/system honored from Settings (N).

---

## 3. Motion language

All motion is Reanimated v4 (worklets via `react-native-worklets/plugin`). Gestures via gesture-handler v2. Tokens live in `src/theme/motion.ts`.

### 3.1 Spring presets

| Preset | `damping` | `stiffness` | `mass` | Use |
|---|---|---|---|---|
| `spring.snappy` | 22 | 320 | 1 | buttons, chips, toggles, tab indicator |
| `spring.smooth` | 26 | 180 | 1 | cards, list reflow, hero scale |
| `spring.bouncy` | 14 | 200 | 1 | success pops, FAB, goal-achieved |
| `spring.sheet` | 30 | 240 | 1.1 | bottom sheet open/settle |
| `spring.gentle` | 30 | 120 | 1 | large content, count-up overshoot |

### 3.2 Timing & easing

| Token | Duration | Easing | Use |
|---|---|---|---|
| `dur.fast` | 120ms | `easeOutQuad` | press feedback, opacity |
| `dur.base` | 220ms | `easeInOutCubic` | most transitions |
| `dur.slow` | 360ms | `easeOutExpo` | sheet/modal, screen fades |
| `dur.count` | 800ms | spring `gentle` | money count-up |

### 3.3 Count-up numbers

`AnimatedMoney` animates a shared value from previous→next **paise** integer with `spring.gentle`, formatting each frame through `money.format()` on the JS side via `useDerivedValue` + `runOnJS`-free Skia/Reanimated text where possible. On first mount it counts from 0. On delta it counts from the prior value. Tabular numerals keep width constant. Reduce-motion: jump straight to final value, no animation.

### 3.4 Shared-element & screen transitions

- **Native-stack** push uses the platform slide; gesture back-swipe runs on the UI thread.
- **Goal/Loan card → detail:** shared-element-style transition — the card’s image/logo and title scale and translate into the detail header using Reanimated layout animations (`entering`/`exiting` + `SharedTransition`). The 3D hero (car) cross-fades from the static poster image into the live GLB once loaded.
- **Add flows** present as bottom sheets / native modal stack, sliding up with `spring.sheet`.

### 3.5 List item entrance & reorder

- FlashList rows use `entering={FadeInDown.springify().damping(26)}` with a small per-index stagger (cap at first ~8 visible to avoid jank on long lists).
- Swipe-to-delete collapses height with `Layout` transition; reorder (categories/accounts) uses long-press drag with `spring.snappy`.

### 3.6 Reduce-motion behavior

When `AccessibilityInfo.isReduceMotionEnabled` (mirrored into a Zustand flag + MMKV cache): disable count-up (instant), disable shared-element scale (instant cross-fade), disable confetti/Lottie loops (show final frame), **disable all 3D GLB scenes** (show static poster), keep only essential opacity fades ≤120ms. A single `useMotionAllowed()` hook gates every animated component.

---

## 4. Component inventory (`src/ui`)

Primitives are copied-in from **react-native-reusables** (shadcn-for-RN) and owned in `src/ui`. Each is themed via NativeWind + tokens, exposes VoiceOver props, and has loading/empty/error/disabled states where relevant.

| Component | Purpose | Key props | States | RNR base |
|---|---|---|---|---|
| `Text` | Typographic primitive | `variant` (token), `color`, `numeric`, `numberOfLines` | — | RNR Text |
| `AnimatedMoney` | Count-up money display | `paise:number`, `size`, `sign`, `colorBySign`, `currency='INR'` | counting / static / reduce-motion | custom (Reanimated) |
| `Button` | Primary action | `variant` (gradient\|solid\|ghost\|destructive), `size`, `loading`, `leftIcon`, `onPress`, `haptic` | default/pressed/loading/disabled | RNR Button |
| `GradientButton` | Signature CTA | gradient `accent.from→to`, Skia fill | + glow on press | custom |
| `Card` | Resting surface | `elevation`, `padding`, `onPress?` | default/pressed | RNR Card |
| `GlassCard` | Premium glass surface | `glow?`, `gradient?`, `intensity` | default/elevated | custom (Skia + blur) |
| `Sheet` / `BottomSheet` | Draggable modal sheet | `snapPoints`, `onClose`, `dismissible`, `header` | open/dragging/settling/closed | RNR + gesture-handler |
| `Input` | Text field | `label`, `error`, `prefix`, `keyboardType`, `clearable` | empty/focused/filled/error/disabled | RNR Input |
| `MoneyInput` | Paise-safe amount field | `valuePaise`, `onChangePaise`, `currency`, `max` | + parse-error | custom (uses `money.ts`) |
| `AmountKeypad` | Amount-first numeric pad | `valuePaise`, `onChange`, `onSubmit`, `quickAmounts`, `decimal` | active/over-max | custom |
| `ProgressRing` | Budget/goal progress | `progress 0..1`, `size`, `colorRamp`, `label`, `track` | under/near/over (color shifts amber→rose) | custom (Skia) |
| `Tag` / `Chip` | Tags, filters, category pills | `color`, `selected`, `removable`, `onPress` | idle/selected/removable | RNR Badge |
| `SegmentedControl` | Income/Expense/Transfer, period switch | `segments`, `value`, `onChange` | + animated thumb | custom (Reanimated) |
| `ListRow` | Transaction/list row | `leading` (icon/avatar), `title`, `subtitle`, `trailing` (money), `swipeActions` | default/pressed/swiped | custom |
| `SwipeableRow` | Swipe-to-edit/delete wrapper | `leftActions`, `rightActions`, `onDelete` | rest/revealing/confirming | gesture-handler |
| `Header` | Screen header | `title`, `large`, `leftAction`, `rightActions`, `subtitle` | collapsed/large | native-stack header |
| `FAB` | Floating quick-add | `icon`, `onPress`, `onLongPress` (quick menu), `expanded` | idle/pressed/expanded | custom |
| `EmptyState` | Empty content | `lottie`, `title`, `body`, `action` | — | custom (Lottie) |
| `LoadingState` | Skeleton/shimmer | `variant` (row\|card\|chart) | — | Skia shimmer |
| `ErrorState` | Inline error | `title`, `body`, `retry` | — | custom |
| `Avatar` | User avatar | `uri`, `initials`, `size` | — | RNR Avatar |
| `Icon` | Unified icon | `name`, `size`, `color` | — | icon set (§9) |
| `Switch` / `Toggle` | Settings toggles | `value`, `onChange` | on/off/disabled | RNR Switch |
| `DonutChart` / `LineChart` / `BarChart` / `Heatmap` | Analytics charts | data + theme | loading/empty | Victory Native XL |
| `InsightCard` | Plain-language insight | `tone` (info\|positive\|warning), `icon`, `text`, `action?` | — | custom |
| `DatePicker` / `MonthPicker` | Date selection | `value (unix-ms)`, `onChange`, `range?` | — | RNR + `date.ts` |
| `Toast` / `Snackbar` | Transient feedback | `tone`, `text`, `undo?` | — | custom |

---

## 5. Navigation map

**Library:** React Navigation v7 + `react-native-bottom-tabs` (native `UITabBar` via SwiftUI) + native-stack. Types in `src/navigation/types.ts`. UI-thread gesture transitions.

### 5.1 Native bottom tabs (5)

| Tab | Icon | Stack root | Purpose |
|---|---|---|---|
| **Dashboard** | home/sparkle | `DashboardStack` | Home: greeting, balance hero, cashflow, upcoming, insights |
| **Transactions** | list | `TransactionsStack` | Full ledger, search/filter entry |
| **Goals** | target/flag | `GoalsStack` | Goals + Loans/EMIs (segmented) |
| **Analytics** | chart | `AnalyticsStack` | Charts, breakdowns, insights, forecast |
| **More** | grid | `MoreStack` | Accounts, Categories, Recurring, Budgets, Export, Backup, Settings |

The center is occupied by a **floating FAB** (quick add) overlaying the tab bar — long-press opens a radial quick-add menu (Expense / Income / Transfer / Goal contribution).

### 5.2 Stacks & modal flows

- **Stacks (native-stack):** each tab has its list→detail stacks (e.g. Transactions → Transaction Detail → Edit; Goals → Goal Detail; Goals → Loan Detail → Prepayment Simulator).
- **Bottom-sheet flows (`BottomSheet`):** Add Expense (keypad), Add Income, Add/Edit Account, Category picker, Tag picker, Filter sheet, Export sheet, Goal contribution, Backup passphrase.
- **Full-screen modals:** Onboarding (pre-tabs), Add Goal (multi-step), Add Loan, Face ID lock overlay (covers everything when locked).

### 5.3 Gesture model

| Gesture | Where | Behavior |
|---|---|---|
| Swipe left/right | Between tabs / period segments | Swipe to switch tab (optional, UI-thread) and to page weekly/monthly views |
| Swipe row left | Transaction / recurring rows | Reveal Edit + Delete; full swipe deletes with undo toast |
| Swipe row right | Transaction rows | Quick-categorize / duplicate |
| Drag down | Any bottom sheet | Rubber-band dismiss; snap points |
| Long-press | FAB | Radial quick-add menu |
| Long-press | List row | Multi-select mode (for bulk delete/export) |
| Long-press + drag | Categories / Accounts manager | Reorder (`sort_order`) |
| Pinch / rotate-drag | 3D car / vault | Orbit the GLB model |
| Pull-to-refresh | Dashboard/Analytics | Re-run aggregates (visual only; data is live) |

---

## 6. Screen-by-screen UX (features A–N)

For each: **layout · primary actions · gestures · loading/empty/error.**

### A. Onboarding + Face ID lock + first account + seed presets

**A1. Face ID lock (security feature, `features/security`)**
- **Layout:** full-screen dark canvas; centered **Rive Face-ID mascot** (state machine: idle-breathing → scanning → unlocked-happy / locked-shake). Below: app name “Arth”, “Unlock to continue,” a “Use PIN” text button.
- **Actions:** auto-trigger `expo-local-authentication` on mount; success → unlock animation → fade to last screen. Fail → mascot shakes (haptic error), offer retry / PIN fallback.
- **Gestures:** tap mascot to retry scan.
- **States:** *loading* (mascot scanning), *error* (Face ID unavailable → PIN keypad), *locked* (after N fails → PIN only). Reduce-motion: static mascot poster + standard system prompt.

**A2. Onboarding (`features/onboarding`)**
- **Layout:** 3–4 paged horizontal flow with Lottie illustrations: (1) welcome “Made for you, Arup,” (2) “100% private, on-device,” (3) create first account(s), (4) confirm preset categories seeded.
- **Actions:** Next/Back (swipe), create account (name, type, opening balance via `MoneyInput`, icon, color), “Enable Face ID” toggle (sets up Keychain key), finish → seeds presets (`db/seed.ts`) → enters tabs.
- **Gestures:** horizontal paging; progress dots.
- **States:** *loading* during DB init/seed (shimmer), *error* if Keychain/biometric setup fails (continue without biometrics, warn).

### B. Income — add earnings (`features/transactions`)

- **Layout:** bottom sheet, **amount-first**: `AmountKeypad` at bottom, large `AnimatedMoney` at top in `income` green. Source row (Salary / Freelance / Other → income category and/or tag), account picker, date (default now), optional note/merchant, **“Make recurring”** toggle (→ recurring rule, e.g. monthly salary).
- **Actions:** Save (gradient CTA, haptic success + Lottie tick), Save & add another. Recurring toggle opens frequency mini-form.
- **Gestures:** drag to dismiss; swipe between Income/Expense/Transfer segment at top.
- **States:** *error* invalid/zero amount (CTA disabled, inline hint); *success* tick + toast.

### C. Expenses — amount-first quick keypad (`features/transactions`)

- **Layout:** the signature add screen. Top: huge `AnimatedMoney` in `expense` rose, currency glyph dimmed. Middle: horizontal category chips (recent first) + “more” → category picker. Quick rows: account, note, merchant, date, **receipt photo** (camera/library), **tags**. Bottom: `AmountKeypad` with quick-amount chips (₹100/₹500/₹1,000) and a decimal key (paise).
- **Actions:** type amount → pick category → Save. Long-press category to set default account. Attach receipt → thumbnail. Save = haptic + tick.
- **Gestures:** drag-down dismiss; swipe segment to Income/Transfer; long-press chip.
- **Transaction list:** grouped by day with day subtotal headers; `ListRow` (category icon w/ color, merchant/note, account, `AnimatedMoney` trailing colored by sign). **Swipe left** = Edit/Delete (undo toast); **swipe right** = duplicate/recategorize. Tap → **Transaction Detail** (all fields, attachments gallery, tags, “Edit”).
- **States:** *loading* row skeletons; *empty* Lottie “No expenses yet — tap the keypad”; *error* (read failure) ErrorState + retry.

### D. Accounts & balances (`features/accounts`)

- **Layout:** horizontally scrollable **glass account cards** (name, type icon, color, live balance via derived SQL = opening + Σtx). Below: **Net worth** strip (`AnimatedMoney`, all non-archived accounts) with sparkline. Transfers list/section.
- **Actions:** add account (sheet), edit, archive (swipe), **transfer** (from→to, amount keypad), reorder (long-press drag).
- **Gestures:** horizontal card carousel; swipe card for edit/archive.
- **States:** *empty* (only at fresh start — handled in onboarding); *loading* shimmer cards; *error* ErrorState.

### E. Categories manager (`features/categories`)

- **Layout:** two segments (Expense / Income). Sectioned list with parent → children (sub-categories), each row: icon, color dot, name, default budget badge, rollover indicator. Presets marked with a subtle “preset” tag.
- **Actions:** add custom (name, **icon picker**, **color picker** from §2.3, parent, `default_budget`, `rollover_enabled`), edit, archive (presets archive-only, not delete), reorder (drag).
- **Gestures:** long-press drag reorder; swipe to archive.
- **States:** always seeded (never truly empty); *error* ErrorState.

### F. Recurring & bills + upcoming (`features/recurring`)

- **Layout:** two sections — **Upcoming** (next 30 days timeline: due date, amount, account, “auto-post” vs “confirm” badge, remind bell) and **Rules** (all recurring rules). Each rule shows frequency (“Monthly · 1st”), next run, last run.
- **Actions:** add rule (type, amount, account, category, frequency/interval, `day_of_month`/`weekday`, start/end, **auto_post** toggle, **remind** toggle → local notification), pause, edit, run-now/confirm a due item (posts a transaction), skip.
- **Gestures:** swipe upcoming item right = “confirm/post now”; left = “skip”; tap rule → edit sheet.
- **States:** *empty* “No recurring items — add your salary or rent”; *loading* shimmer; *error* ErrorState. Recurrence math lives in `lib/recurrence.ts` (tested).

### G. Budgets / envelopes (`features/budgets`)

- **Layout:** month switcher at top (MonthPicker, swipe to change month). Grid/list of category **`ProgressRing`** cards: spent / limit, % ring (color ramps green→amber→rose as it approaches/exceeds), remaining `AnimatedMoney`, rollover-in chip. A top summary ring = total budgeted vs spent.
- **Actions:** set/edit limit per category (sheet, keypad), toggle **rollover** (carries unspent to next month — `lib/budget.ts`), seed new month from `categories.default_budget`. Over-budget rows show warning + optional alert.
- **Gestures:** swipe to change month; tap ring → category-month detail (transactions in that envelope).
- **States:** *empty* “No budgets set for June — tap a category to add a limit”; *over-budget* amber/rose ring + InsightCard; *loading* ring skeletons; *error* ErrorState.

### H. Goals (`features/goals`)

**H1. Goals list**
- **Layout:** rich cards (alt violet→indigo accent). Each goal: **custom image** background (or category illustration), brand **logo** chip, name, `ProgressRing` (saved/target), on-track/behind pill, target date, monthly contribution. Car goals show a **3D badge** or rotating mini car thumbnail.
- **Actions:** add goal (FAB / +), contribute (sheet → keypad → `goal_contributions`), **sweep leftover income** (suggest moving month surplus into a goal).
- **Gestures:** tap → Goal Detail (shared-element image/logo); long-press → reorder priority.
- **States:** *empty* Lottie “Set your first goal — a car? a trip?”; *achieved* → **confetti Lottie** + status badge; *loading* shimmer.

**H2. Goal detail (esp. CAR goal)**
- **Layout:** header = **3D car GLB viewer** (react-three-fiber) if `model_uri` present, else hero `image_uri` + `logo_uri`. Below: big `ProgressRing` + saved/target `AnimatedMoney`, on-track/behind insight, target date, suggested monthly contribution, contributions history list, car meta (`make/model/variant/price` from `meta` json).
- **Actions:** contribute, edit goal, pause/resume, mark achieved, change image/logo/model.
- **Gestures:** **drag/pinch to orbit** the 3D car; pull-to-contribute; swipe contributions to delete.
- **States:** *3D loading* → static poster with shimmer until GLB ready; *reduce-motion/low-power* → static poster (no GLB); *behind* → amber insight “Increase to ₹X/mo to hit target.”

**H3. Add goal (multi-step modal)**
- **Layout:** steps: kind (car/home/travel/gadget/emergency/custom), name, target amount (keypad), target date, monthly contribution (or auto-suggest from target/date), image + logo pickers, **optional GLB** (for car), color, priority.
- **Actions:** auto-suggest contribution (`target / monthsRemaining`), save.
- **States:** *error* invalid target/date; auto-suggest preview updates live.

### I. EMIs / Loans (`features/loans`)

**I1. Loans list**
- **Layout:** loan cards (logo/image, lender, principal, EMI amount, outstanding `AnimatedMoney`, months left, `ProgressRing` of paid/total, next EMI due chip). Status: active/closed.
- **Actions:** add loan, pay EMI (posts transaction + marks schedule row paid), close.
- **States:** *empty* “No loans — add an EMI to track payoff”; *loading* shimmer.

**I2. Add loan**
- **Layout:** principal, annual rate, tenure (months), **method (reducing / flat)** segmented, start date, EMI day, account, logo/image. Live preview of computed **EMI amount** and first-month split.
- **Actions:** compute EMI + full amortization (`lib/amortization.ts`, tested), save → generates `loan_schedule`.

**I3. Loan detail — amortization + prepayment simulator**
- **Layout:** header card (outstanding, EMI, rate, months left, payoff date). **Amortization table** (`FlashList`, mono tabular): installment #, due date, principal part, interest part, EMI, outstanding after, status. A small stacked bar shows principal-vs-interest over time. **Prepayment simulator** section: enter a part-payment amount + date → shows **interest saved** and **tenure reduced** side-by-side (before/after).
- **Actions:** mark EMI paid (links transaction), simulate prepayment, apply prepayment (regenerates schedule), close loan.
- **Gestures:** horizontal scroll the wide table inside `overflow-x` container; swipe a schedule row to mark paid/prepaid.
- **States:** *loading* table skeleton; *empty* (n/a once generated); *error* recompute ErrorState; *closed* loan → muted styling + “Closed” badge.

### J. Analytics dashboard + insight cards (`features/analytics`)

- **Layout (Analytics tab):** period segmented (Daily / Weekly / Monthly) + account/category filter chips. Cards:
  - **Net-worth trend** (LineChart over time).
  - **Cashflow in/out** (BarChart, income green vs expense rose) with month-over-month delta.
  - **Category donut** (DonutChart with center total; tap slice → drill-down).
  - **Top merchants** (ranked list).
  - **Calendar heatmap** (spend intensity per day).
  - **Balance forecast** (projected line using recurring rules — alt accent).
  - **Insight cards** (`InsightCard`): MoM deltas, anomaly/unusual-spend (“Dining is 38% above your 3-month average”), on-track budget summary — plain language, tone-colored.
- **Actions:** change period (swipe), filter by account/category, drill into category/merchant, jump to filtered transaction list.
- **Gestures:** swipe period; tap chart segments; pinch-free (charts are tap-driven).
- **States:** *empty* “Not enough data yet — log a few transactions”; *loading* chart shimmer; *error* per-card ErrorState (one failing card doesn’t blank the screen). Aggregation in `lib/analytics.ts` over SQL aggregates (tested).

**Dashboard/Home (Dashboard tab):** greeting (“Good evening, Arup” + avatar), **balance hero** = `GlassCard` with Skia glow + **3D coin/vault** + net-worth `AnimatedMoney` count-up; this-month cashflow mini; upcoming bills strip; 1–2 top insight cards; quick links. FAB center for add.

### K. Search / filter + saved presets (`features/search`)

- **Layout:** search bar (text → note/merchant), expandable **Filter sheet**: amount range (dual keypad/slider), date range, category multi-select, account multi-select, tag multi-select, type. Results = transaction list with live count + summed total. **Saved presets** row (chips) at top.
- **Actions:** apply filters (Zustand `filters.store.ts`), save current filter as preset, clear, export results (→ Export sheet).
- **Gestures:** swipe to remove a preset chip; pull-to-refresh.
- **States:** *empty* “No matches — adjust filters”; *loading* shimmer; *error* ErrorState.

### L. Export (`features/export`)

- **Layout:** bottom sheet: choose **scope** (current filter / a period / selected rows), **format** (PDF report / CSV / optional XLSX), included columns. Preview summary (count, total, date range).
- **Actions:** generate → PDF via `expo-print` + `lib/pdf.ts` (branded report: header, totals, category breakdown, table); CSV via `papaparse` + `lib/csv.ts`; **XLSX via SheetJS loaded from CDN at build only (frozen 0.18.5)** — never `npm install xlsx`. Share via `expo-sharing` (iOS share sheet).
- **States:** *loading* generation progress; *success* → share sheet + toast; *error* (no rows / generation fail) ErrorState.

### M. Backup / restore (`features/backup`)

- **Layout:** Backup card (last backup time, size, includes attachments manifest) + Restore card. Passphrase entry sheet with strength meter and warning copy (“This passphrase is the only way to decrypt — store it safely”).
- **Actions:** **Export encrypted backup** — full DB snapshot + attachments manifest, **AES-encrypted with a passphrase-derived key** (`lib/backup.ts`, tested), share to Files / iCloud Drive / AirDrop via `expo-sharing`. **Import/restore** — pick file, enter passphrase, validate, confirm destructive replace, restore on new phone. 100% offline.
- **Gestures:** drag dismiss sheets.
- **States:** *loading* encrypt/decrypt progress; *success* tick + path; *error* wrong passphrase / corrupt file (clear, non-leaky message); confirm dialog before overwrite on restore.

### N. Settings (`features/settings`)

- **Layout:** grouped list: **Appearance** (theme: dark/light/system, accent: emerald/violet), **Currency display** (symbol/grouping — INR fixed), **Security** (Face ID toggle, change PIN, auto-lock timeout), **Manage** (categories, accounts), **Data** (backup/restore, clear data with double-confirm), **About** (app name, version, “Made for Arup,” licenses).
- **Actions:** toggle theme (instant, animated cross-fade), toggle Face ID (re-auth required), open managers.
- **Gestures:** standard list; toggles with haptic.
- **States:** *error* if biometric/Keychain change fails; destructive actions gated by confirm.

---

## 7. Premium graphics & 3D pipeline (`src/graphics`)

This is the “state-of-the-art, made for Arup” layer. Four engines, each with a precise job. **All gated by `useMotionAllowed()` + a low-power check**; every 3D/heavy asset has a static fallback.

### 7.1 When to use what

| Engine | Library | Used for |
|---|---|---|
| **Lottie** (`graphics/lottie/`) | `lottie-react-native` | Non-interactive micro-animations: success ticks, **confetti on goal achieved**, empty-state illustrations, loading spinners, onboarding art. JSON in `assets/lottie/`. |
| **Rive** (`graphics/rive/`) | `rive-react-native` | **Interactive, state-machine-driven** premium pieces: the **Face-ID lock mascot** (idle/scan/unlock/fail), an animated balance reaction, **goal-progress character** that reacts to % saved. `.riv` in `assets/rive/`. |
| **react-three-fiber** (`graphics/three/`) | `@react-three/fiber` + `three` + `expo-gl` + `@react-three/drei` | **Real 3D GLB models from Blender**: rotating **3D car** on the car goal, **3D coins/vault** on the dashboard hero, optional 3D goal/category **badges/trophy**. |
| **react-native-skia** (`graphics/skia/`) | `@shopify/react-native-skia` | Custom 2.5D effects: **glassmorphism backings**, gradient fills, **glow** behind hero numbers, **progress rings**, chart backdrops, shimmer skeletons. |

### 7.2 Blender → GLB → app workflow

1. **Model in Blender** (see list below); keep low-poly, real-world scale, clean topology, baked PBR where possible.
2. **Bake & texture** — PBR materials, bake AO/lighting into a small texture atlas (≤1K, ideally 512²) to avoid runtime lighting cost.
3. **Export glTF Binary (`.glb`)** with **Draco mesh compression** enabled; strip cameras/unused nodes; embed/atlas textures.
4. **Budget gate:** each GLB **< 1–2 MB**. If over, decimate / reduce textures.
5. **Place in `assets/glb/`**; reference via `goals.model_uri` / `loans.image_uri` (3D only where a GLB exists).
6. **Load with `expo-gl` + three** inside a `<Canvas>` (`@react-three/fiber`); use `useGLTF` (drei) with Draco loader; **lazy-load** the scene component (`React.lazy` / dynamic import) so the bundle/screen isn’t blocked.
7. **Render:** single directional light + environment/IBL from a tiny baked HDRI or flat env; `dampingFactor` orbit controls (drei) for drag/pinch; cap DPR (e.g. `dpr={[1,2]}`) and frameloop to `demand` when idle.
8. **Fallbacks:** if reduce-motion, low-power mode, GLB load error, or device below a perf threshold → render the static **poster image** (`image_uri`) instead. Never hard-fail to a blank canvas.

### 7.3 Blender modeling list

| Asset | Where used | Notes |
|---|---|---|
| **Car** (generic sedan/hatch, swappable color) | Car-goal hero | Orbitable; tint to goal color; <1.5MB |
| **Coin stack / Vault** | Dashboard balance hero | Slow auto-rotate + Skia glow behind |
| **Trophy / Flag** | Goal achieved / generic goal badge | Small, reused across goals |
| **Category badge tokens** (optional) | Category/goal accents | Tiny, optional, reduce-motion off |
| **Lock / shield** (optional, or via Rive) | Security/Face-ID screen | Prefer Rive for interactivity |

### 7.4 Specific premium moments

- **Dashboard 3D hero:** `GlassCard` (Skia glass + `accent.glow`) with the **vault/coins GLB** softly rotating behind the net-worth `AnimatedMoney`; on pull-to-refresh the coins do a single spin.
- **Car-goal viewer:** full GLB orbit (drag/pinch) in the goal detail header, tinted to the goal color, cross-fading from poster→3D on load.
- **Face-ID Rive mascot:** drives the entire lock screen emotionally (scan → unlock pop with `spring.bouncy` + haptic success; fail → shake + error haptic).
- **Goal achieved:** Rive character celebration + Lottie confetti + bouncy badge.

---

## 8. Accessibility (WCAG AA target)

- **Dynamic Type:** all `Text` variants scale with `fontScale` (use `PixelRatio.getFontScale()` / `allowFontScaling`); money sizes scale but cap to avoid layout break; the `AmountKeypad` keys grow with type size.
- **VoiceOver labels:** money announced fully and correctly — e.g. `accessibilityLabel="Expense, one thousand two hundred rupees, Dining, HDFC, today"` (built from `money.format` + category/account). Charts expose a **textual summary** (`accessibilityLabel` on the chart container: “Spending donut: Dining 32%, Grocery 21%…”) plus per-segment labels; the calendar heatmap announces date + amount per cell.
- **Contrast:** all text vs its surface meets **AA (4.5:1 body, 3:1 large)**; the on-emerald `text.inverse` and light-theme accents in §2.2 are chosen for AA on white; semantic colors paired with icon/chevron so meaning isn’t color-only.
- **Focus order:** logical top→bottom, action sheets trap focus and restore on dismiss; primary CTA reachable; headers grouped.
- **Reduce-motion:** see §3.6 — disables count-up, 3D, confetti, shared-element scale.
- **Tap targets:** minimum **44×44pt**; keypad keys, FAB, row affordances, toggles all ≥44pt; swipe actions also have a tap-accessible equivalent (row → detail → Edit/Delete) so destructive actions aren’t gesture-only.
- **Haptics never the only signal:** paired with visual/auditory feedback.

---

## 9. Iconography, illustration & haptics

### 9.1 Iconography
- **Single icon set** (line-style, 1.75px stroke, rounded joins) for UI; recommend a consistent set (e.g. Lucide/Phosphor exported locally as an icon font/SVG set) surfaced via the `Icon` primitive. Category icons are a curated subset matching presets (§2.3) plus a picker for custom categories. Account-type icons (bank/cash/wallet/card/investment). Sizes: 16 / 20 / 24 / 28. Color via token.

### 9.2 Illustration
- **Lottie** for empty/success/onboarding illustrations (on-brand emerald/teal palette, dark-aware). **Rive** for interactive mascots. **Skia** for ambient gradients/glow. Keep a consistent rounded, soft, slightly 3D illustration style matching the glass aesthetic. No clip-art; no off-brand stock.

### 9.3 Haptics map (`expo-haptics`)

| Action | Haptic |
|---|---|
| Save transaction / contribution / EMI paid | `notificationAsync(Success)` |
| Goal achieved | `Success` + sustained celebration |
| Invalid input / wrong passphrase / Face ID fail | `notificationAsync(Error)` |
| Over-budget crossed | `notificationAsync(Warning)` |
| Keypad key press | `selectionAsync` (light) |
| Tab change / segment change | `selectionAsync` |
| Toggle / switch | `impactAsync(Light)` |
| FAB long-press menu open | `impactAsync(Medium)` |
| Swipe-to-delete confirm | `impactAsync(Medium)` |
| Sheet snap / dismiss | `impactAsync(Light)` |
| Pull-to-refresh trigger | `impactAsync(Light)` |

Haptics respect a Settings toggle and are skipped when the system has them disabled.

---

## 10. Design workflow note — Figma & Stitch → NativeWind

This project ships high-fidelity before/while coding so the dark-first premium look is locked in.

1. **Tokens as Figma Variables.** Recreate §2 (colors dark+light, type scale, spacing, radius, elevation) as **Figma Variables** with two modes (Dark/Light). Variables map 1:1 to `src/theme/tokens.ts`. This is the contract between design and code.
2. **Component library in Figma.** Build the §4 primitives (Text, GradientButton, GlassCard, AmountKeypad, ProgressRing, ListRow, etc.) as Figma components with variants matching the documented states/props — so mockups are built from the same system the app uses (and Code Connect can map Figma components → `src/ui` components).
3. **Stitch for rapid high-fidelity screens.** Use **Stitch** (Google’s AI UI generator) to quickly draft full screens (dashboard, add-expense keypad, goal detail) from this spec’s descriptions, then import/refine into the Figma file against the real variables — fast way to explore layout/feel before pixel-polishing.
4. **High-fi mockups for every A–N screen** in both themes, including empty/loading/error variants and the premium moments (3D hero, car viewer, Face-ID mascot frames as stills).
5. **Token export → NativeWind.** Export Figma Variables (via the Variables REST API / a tokens plugin) to a JSON, transform into `src/theme/tokens.ts` (and `tokens.cjs` for Tailwind), so `tailwind.config.js` and `useTheme()` stay the single source of truth. Re-export on any token change keeps Figma and code in lock-step.
6. **Motion handoff.** Capture the §3 spring/timing tokens in Figma prototype interactions / a motion spec page; Lottie and Rive pieces are authored separately (After Effects→Lottie, Rive editor) and dropped into `assets/`.
7. **3D handoff.** Blender files live alongside `assets/glb/`; the modeling list (§7.3) and budget (§7.2) are the brief for the 3D artist (or Arup).

> The output of this workflow is: a Figma library whose variables == `src/theme` tokens, high-fi mockups for all screens/states, and a clear motion + 3D + Lottie/Rive asset brief — so engineering can build each screen directly from this document and the matching Figma frames.
