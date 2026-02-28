-- SubTrack initial schema
-- Run this in your Supabase project: SQL Editor → New query → paste → Run

-- ─── Extensions ───────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ─── user_profiles ────────────────────────────────────────────────────────────
create table public.user_profiles (
  id                  uuid primary key references auth.users on delete cascade,
  onesignal_player_id text,
  created_at          timestamptz default now() not null
);

alter table public.user_profiles enable row level security;

create policy "Users can read own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "Users can upsert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

-- ─── subscriptions ────────────────────────────────────────────────────────────
create table public.subscriptions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users on delete cascade not null,
  name              text not null,
  amount            numeric(10, 2) not null check (amount >= 0),
  currency          text not null default 'USD',
  billing_cycle     text not null check (billing_cycle in ('weekly', 'monthly', 'yearly')),
  next_billing_date date not null,
  category          text,
  brand_color       text,
  is_active         boolean not null default true,
  notes             text,
  created_at        timestamptz default now() not null
);

alter table public.subscriptions enable row level security;

create policy "Users can read own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id);

create policy "Users can insert own subscriptions"
  on public.subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own subscriptions"
  on public.subscriptions for update
  using (auth.uid() = user_id);

create policy "Users can delete own subscriptions"
  on public.subscriptions for delete
  using (auth.uid() = user_id);

-- Index for efficient per-user queries
create index subscriptions_user_id_idx on public.subscriptions (user_id);
create index subscriptions_next_billing_date_idx on public.subscriptions (next_billing_date);

-- ─── notification_log ─────────────────────────────────────────────────────────
create table public.notification_log (
  id                uuid primary key default gen_random_uuid(),
  subscription_id   uuid references public.subscriptions on delete cascade not null,
  sent_at           timestamptz default now() not null,
  notification_type text not null default 'upcoming_charge'
);

alter table public.notification_log enable row level security;

-- Notification log is service-role only (written by Edge Function)
-- No client-side policies needed
