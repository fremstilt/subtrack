# SubTrack — Project Context for Claude

## What this is
A premium subscription tracking app for iOS and Android. Users connect their subscriptions manually, track upcoming charges, and get notified 48 hours before a billing event. The design philosophy is "financial tool built by a design studio" — not a startup MVP aesthetic.

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo SDK 54 with Expo Router v6 (file-based) |
| Language | TypeScript (strict mode) |
| Styling | NativeWind v4 (Tailwind for React Native) |
| State | Zustand |
| Backend | Supabase (auth + postgres + edge functions) |
| Notifications | OneSignal |
| Animations | React Native Reanimated 3 |
| Navigation | Expo Router (file-based, stack + tabs) |

## Project Structure

```
/app
  /(tabs)
    _layout.tsx         → Tab navigator config
    index.tsx           → Dashboard (home)
    subscriptions.tsx   → All subscriptions list
    analytics.tsx       → Spending overview + charts
  /subscription
    [id].tsx            → Subscription detail (full screen)
    add.tsx             → Add new subscription (bottom sheet modal)
  _layout.tsx           → Root layout (auth gate, providers)
  +not-found.tsx

/components
  /ui                   → Reusable primitives (Button, Card, Sheet, Input, etc.)
  /subscription         → Subscription-specific (SubscriptionCard, PaymentRow, etc.)

/lib
  supabase.ts           → Supabase client init + typed helpers
  notifications.ts      → OneSignal setup + permission request
  utils.ts              → Formatting, date helpers, color utilities

/store
  subscriptions.ts      → Zustand store (subscriptions + loading states)
  auth.ts               → Auth state store

/constants
  colors.ts             → Full design token palette (see below)
  fonts.ts              → Typography scale

/supabase
  /functions
    notify-upcoming/    → Edge function: daily billing reminders
  /migrations/          → SQL migration files
```

## Design Tokens

### Colors (`/constants/colors.ts`)
```ts
background:       '#0A0A0F'
surface:          '#13131A'
surfaceElevated:  '#1C1C26'
accentPrimary:    '#7B6EF6'   // soft purple — trust, premium
accentSecondary:  '#4ECDC4'   // teal — positive/active states
danger:           '#FF6B6B'   // warm red — cancellation prompts
textPrimary:      '#F0F0FF'   // warm white
textSecondary:    '#8888AA'
border:           'rgba(255,255,255,0.06)'
```

### Typography
- Heading: 28px / weight 700 / letterSpacing -0.3
- Subheading: 17px / weight 600
- Body: 15px / weight 400
- Caption: 12px / weight 400
- Fonts: SF Pro (iOS), Roboto (Android) — system fonts only, no custom font loading

### Radii
- Cards: 20px
- Buttons: 14px
- Inputs: 12px
- Bottom sheets: 24px (top corners only)

## Architecture Decisions

### Navigation
- Tabs (Dashboard, Subscriptions, Analytics) are the core shell
- "Add Subscription" is a modal sheet presented over the tabs, not a tab itself
- Subscription detail is a full-screen push within a stack navigator nested above tabs
- Auth flow lives outside the tab structure — redirect unauthenticated users to `/auth`

### Data Flow
- All subscription data lives in the Zustand store (`/store/subscriptions.ts`)
- The store hydrates from Supabase on app launch and after mutations
- Optimistic updates: UI updates immediately, Supabase write happens async
- No React Query — Zustand + direct Supabase calls keeps the footprint small
- Currency is display-only — user picks a currency label, stored as text, formatted on render. No FX conversion.

### Supabase
- Use Row Level Security (RLS) on all tables — users can only read/write their own rows
- Typed DB client: generate types from schema with `supabase gen types typescript`
- Client-side auth: Supabase magic link only (Apple/Google deferred to post-v1)

### Animations
- Every card press: `scale(0.97)` with spring physics via Reanimated
- Modals / bottom sheets: slide up with spring (damping 20, stiffness 200)
- Number changes (hero spend total): animated with `useAnimatedProps` + `re-animated` interpolation
- No `setTimeout` hacks for animations — use Reanimated worklets exclusively

### Notifications
- OneSignal handles device token registration on app launch
- User's OneSignal player ID is stored in a `user_profiles` table alongside the user record
- A Supabase Edge Function (`notify-upcoming`) runs on a daily CRON schedule
- It queries subscriptions where `next_billing_date = CURRENT_DATE + 2` and sends via OneSignal REST API
- Deep link format: `subtrack://subscription/{id}`

## Conventions

### File naming
- Components: PascalCase (`SubscriptionCard.tsx`)
- Hooks: camelCase with `use` prefix (`useSubscriptions.ts`)
- Utilities: camelCase (`formatCurrency.ts`)
- Constants: camelCase exports from typed files

### Component patterns
- Prefer function components with explicit return types
- Props interfaces defined inline above the component (not in separate file unless shared)
- No default exports from `index.ts` barrel files — import directly from source files
- Avoid inline styles; use NativeWind className or StyleSheet for dynamic values only

### TypeScript
- Strict mode: no `any`, no implicit returns, no non-null assertions without comment
- Database types: always use generated Supabase types, never hand-roll DB shapes
- Zod for runtime validation of user input (form data before Supabase writes)

### Styling
- NativeWind className for layout and static styles
- StyleSheet.create or inline style prop only for dynamic values (brand color, computed dimensions)
- Dark theme only — no light mode for v1

### State
- Zustand slices are flat — avoid deeply nested store state
- Side effects (Supabase calls) live in store actions, not in components
- Components subscribe to minimal store slices to prevent unnecessary re-renders

## Database Schema

### `subscriptions`
```sql
id               uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id          uuid REFERENCES auth.users NOT NULL
name             text NOT NULL
amount           numeric(10,2) NOT NULL
currency         text DEFAULT 'USD'
billing_cycle    text CHECK (billing_cycle IN ('weekly','monthly','yearly'))
next_billing_date date NOT NULL
category         text
brand_color      text  -- hex string, e.g. '#E50914'
is_active        boolean DEFAULT true
notes            text
created_at       timestamptz DEFAULT now()
```

### `notification_log`
```sql
id                uuid PRIMARY KEY DEFAULT gen_random_uuid()
subscription_id   uuid REFERENCES subscriptions
sent_at           timestamptz DEFAULT now()
notification_type text
```

### `user_profiles`
```sql
id                uuid PRIMARY KEY REFERENCES auth.users
onesignal_player_id text
created_at        timestamptz DEFAULT now()
```

## Known Constraints / Gotchas
- Expo Go does not support OneSignal — always test notifications on a dev build (`eas build --profile development`)
- NativeWind v4 requires the Babel plugin AND Metro config — do not skip either
- Reanimated 4 uses a Metro plugin (`wrapWithReanimatedMetroConfig` in metro.config.js) — NOT a Babel plugin
- Supabase RLS must be enabled before production — write policies in migrations, not manually in the dashboard
- `next_billing_date` should always be stored in the user's local date (not UTC) to avoid off-by-one notification issues
- Billing history on detail screen is computed backwards from `next_billing_date` + `billing_cycle` — no separate payments table
- Charts: `react-native-gifted-charts` (bar chart for monthly spend, pie chart for category breakdown)

## Brand Color Suggestions (Built-in)
When a user types a known service name, auto-suggest:
```
Netflix    → #E50914   Entertainment
Spotify    → #1DB954   Entertainment
Apple      → #555555   Productivity
GitHub     → #24292E   Productivity
Notion     → #000000   Productivity
Figma      → #F24E1E   Productivity
Adobe      → #FF0000   Productivity
Slack      → #4A154B   Productivity
YouTube    → #FF0000   Entertainment
Disney+    → #113CCF   Entertainment
HBO Max    → #5822C8   Entertainment
```
