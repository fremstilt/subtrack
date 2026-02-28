# SubTrack — Build Plan

## Overview
Four phases from scaffolding to production-ready. Each phase produces something runnable — no phase ends with broken code.

---

## Phase 1 — Foundation
*Goal: App boots, navigates, auth works, DB is ready. No real UI yet.*

### 1.0 Account Setup (manual steps before coding)
- [ ] Create Expo account at expo.dev + install EAS CLI (`npm i -g eas-cli && eas login`)
- [ ] Create new Supabase project in your existing account — note the project URL + anon key

### 1.1 Project Scaffolding
- [ ] `create-expo-app` with TypeScript template
- [ ] Configure Expo Router (file-based navigation)
- [ ] Install all dependencies:
  - `nativewind` + `tailwindcss` + Babel/Metro config
  - `react-native-reanimated` + Babel plugin
  - `@supabase/supabase-js` + `react-native-url-polyfill`
  - `zustand`
  - `react-native-onesignal`
  - `zod`
  - `react-native-gesture-handler`
  - `react-native-safe-area-context`
  - `expo-secure-store` (for Supabase session persistence)
- [ ] Configure `tsconfig.json` with strict mode
- [ ] Set up `.env` with Supabase URL, anon key, OneSignal App ID

### 1.2 Design System Setup
- [ ] `/constants/colors.ts` — full token palette
- [ ] `/constants/fonts.ts` — typography scale
- [ ] Configure NativeWind with custom theme (extend Tailwind with design tokens)
- [ ] Create base UI primitives:
  - `Text` — typed variants (heading/subheading/body/caption)
  - `Card` — surface with rounded corners + optional gradient
  - `Button` — primary/secondary/danger variants with Reanimated press scale
  - `Screen` — safe-area wrapper with background color

### 1.3 Supabase Setup
- [ ] Create Supabase project
- [ ] Write migration: `subscriptions` table with RLS
- [ ] Write migration: `notification_log` table
- [ ] Write migration: `user_profiles` table
- [ ] Enable RLS + write policies (users see only their own rows)
- [ ] `/lib/supabase.ts` — typed client with AsyncStorage session adapter
- [ ] Generate TypeScript types from schema

### 1.4 Auth Flow
- [ ] `/store/auth.ts` — Zustand auth store
- [ ] `/app/auth.tsx` — Sign in screen (magic link only)
- [ ] Root `_layout.tsx` — auth gate (redirect unauthenticated → `/auth`)
- [ ] Session persistence via `expo-secure-store`
- [ ] Sign out action wired to profile/settings

### 1.5 Navigation Shell
- [ ] `/(tabs)/_layout.tsx` — bottom tab navigator
  - Dashboard (home icon), Subscriptions (list icon), Analytics (chart icon)
  - Tab bar styled: surface background, accent color for active
- [ ] Placeholder screens for all 3 tabs
- [ ] Stack navigator for `/subscription/[id]` and `/subscription/add`

**Phase 1 exit criteria:** App launches, user can sign in, sees 3 empty tab screens, DB schema is deployed.

---

## Phase 2 — Core Screens
*Goal: Full CRUD for subscriptions, all 5 screens functional and styled.*

### 2.1 Zustand Store
- [ ] `/store/subscriptions.ts`:
  - State: `subscriptions[]`, `isLoading`, `error`
  - Actions: `fetchSubscriptions`, `addSubscription`, `updateSubscription`, `deleteSubscription`, `toggleActive`
  - Optimistic updates on add/delete
- [ ] Hydrate store on auth state change (fetch on sign-in)

### 2.2 Dashboard Screen (`/app/(tabs)/index.tsx`)
- [ ] Greeting header ("Good morning, Lars") + avatar placeholder
- [ ] **Hero section**: animated monthly total — large 40px bold number
  - Animated number transition when value changes
- [ ] Upcoming payments horizontal scroll:
  - `UpcomingPaymentCard` component: logo area, name, days until, amount
  - Brand color as subtle left-border or tinted background
- [ ] "Next 7 days" vertical list, sorted by `next_billing_date`
- [ ] FAB (floating action button) bottom-right, glow effect, opens Add sheet

### 2.3 All Subscriptions Screen (`/app/(tabs)/subscriptions.tsx`)
- [ ] Group subscriptions by category
- [ ] `SubscriptionCard` component:
  - Colored logo area (brand color bg + first-letter fallback)
  - Name, billing cycle badge, next date, monthly equivalent amount
  - Active/paused visual state (grayed out when paused)
- [ ] Swipe-left action: Delete (danger red) + Cancel prompt
- [ ] Swipe-right action: Toggle paused state (haptic feedback on swipe commit)
- [ ] Empty state: illustration + "Add your first subscription" CTA

### 2.4 Add Subscription Sheet (`/app/subscription/add.tsx`)
- [ ] Bottom sheet modal (spring animation, 24px top radius)
- [ ] Form fields:
  - Name (text input with brand suggestions)
  - Amount + Currency selector
  - Billing cycle (segmented control: Weekly / Monthly / Yearly)
  - Next billing date (date picker)
  - Category (horizontal chip selector)
  - Brand color (circular color swatches + custom hex input)
  - Notes (multiline, optional)
- [ ] Smart suggestions: typing "Netflix" → auto-fills color + category
- [ ] Zod validation before submit
- [ ] "Add Subscription" button — full width, accent color, loading state
- [ ] Keyboard-aware scroll (inputs don't hide behind keyboard)

### 2.5 Subscription Detail Screen (`/app/subscription/[id].tsx`)
- [ ] Colored gradient header using brand color (LinearGradient)
- [ ] Stats section: amount, next billing date, total paid this year
- [ ] Billing history: last 6 payments (computed from `next_billing_date` + cycle)
- [ ] Active / Paused toggle with animated state change
- [ ] Edit button (opens add sheet pre-filled)
- [ ] Danger zone: "Cancel Subscription" → confirmation bottom sheet → delete

### 2.6 Analytics Screen (`/app/(tabs)/analytics.tsx`)
- [ ] Monthly spend bar chart (last 6 months) — `react-native-gifted-charts`
- [ ] Category breakdown donut chart
- [ ] Annual projection stat
- [ ] "Unused subscriptions" nudge section (is_active = true but no interaction in 30+ days — flag in DB or compute client-side)
- [ ] Smooth chart entrance animations

**Phase 2 exit criteria:** Full CRUD works, all screens are navigable and styled to spec, real data flows from Supabase.

---

## Phase 3 — Notifications
*Goal: Push notifications delivered on schedule, deep links working.*

### 3.1 OneSignal Integration
- [ ] Install OneSignal SDK, configure App ID
- [ ] Request notification permissions on first launch (after auth)
- [ ] Capture player ID on SDK init → write to `user_profiles.onesignal_player_id`
- [ ] Register deep link handler: `subtrack://subscription/{id}` → navigate to detail

### 3.2 Supabase Edge Function
- [ ] `/supabase/functions/notify-upcoming/index.ts`
  - Query subscriptions where `next_billing_date = CURRENT_DATE + 2` and `is_active = true`
  - Join with `user_profiles` to get `onesignal_player_id`
  - POST to OneSignal REST API for each match
  - Write to `notification_log`
- [ ] CRON schedule: daily at 09:00 UTC (configure in `supabase/config.toml`)
- [ ] Error handling: log failures, don't retry silently

### 3.3 Deep Link Configuration
- [ ] Configure URL scheme `subtrack://` in `app.json`
- [ ] Handle cold-start deep links (app not running when notification tapped)
- [ ] Handle warm deep links (app in background)

**Phase 3 exit criteria:** Notification arrives 48h before a subscription billing date, tapping opens the correct detail screen.

---

## Phase 4 — Polish
*Goal: Production quality. Animations, edge cases, performance, app store ready.*

### 4.1 Animation Pass
- [ ] Card press scale (0.97) on all interactive cards — Reanimated `withSpring`
- [ ] Hero number: animated interpolation on value change
- [ ] Bottom sheet spring entrance (damping 20, stiffness 200)
- [ ] Tab bar icon scale on press
- [ ] Skeleton loading states (pulsing placeholders while data loads)
- [ ] List item entrance stagger animation (cards animate in sequentially)

### 4.2 Error Handling & Edge Cases
- [ ] Offline state detection + banner ("You're offline — showing cached data")
- [ ] Auth token expiry → silent refresh, then sign-out if refresh fails
- [ ] Empty states for all screens (no subscriptions, no upcoming, no analytics data)
- [ ] Form validation error messages (inline, not toast)
- [ ] Confirm dialogs for destructive actions (delete, cancel subscription)

### 4.3 Performance
- [ ] Memoize list item components (`React.memo`)
- [ ] `useCallback` for list render functions in FlatList
- [ ] Avoid re-renders: audit Zustand selectors to subscribe to minimal slices
- [ ] Image/icon caching for any remote brand logos (if added later)

### 4.4 Haptics
- [ ] `expo-haptics`: light impact on card press, medium on swipe commit, error pattern on failed save
- [ ] Swipe gesture velocity threshold before triggering action haptic

### 4.5 App Store Prep
- [ ] `app.json` / `eas.json` — configure bundle IDs, build profiles
- [ ] EAS Build: development + production profiles
- [ ] Privacy manifest (iOS 17+) — declare API usage
- [ ] App icons + splash screen (use Expo's asset pipeline)
- [ ] OTA updates via EAS Update configured

### 4.6 Testing
- [ ] Unit tests for utility functions (date math, currency formatting, billing cycle calculations)
- [ ] Integration test for Supabase RLS (user A cannot read user B's subscriptions)
- [ ] E2E smoke test: add subscription → appears on dashboard → notification log entry created

**Phase 4 exit criteria:** Submittable to App Store and Google Play. Zero known crashes. All animations match spec.

---

## Parking Lot (Post-v1)
- Import subscriptions from bank transaction history (PDF parsing)
- Currency conversion (FX rates API)
- Shared subscriptions (split costs with family)
- Apple Watch companion app
- CSV export
- Widget (iOS/Android home screen)
- Light mode
