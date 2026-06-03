-- ============================================================
-- Migration 001 — Extensions + profiles
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------
-- profiles
-- Mirrors auth.users 1:1. Created automatically via trigger
-- when a new user signs up through Supabase Auth.
-- ----------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text,
  avatar_url    text,
  -- 'parent' | 'family'
  -- Set once during onboarding. Drives which interface the app loads.
  role          text not null default 'family'
                  check (role in ('parent', 'family')),
  push_token    text,           -- Expo push token, updated on each app launch
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Row-level security
alter table public.profiles enable row level security;

-- Users can read their own profile
create policy "users: read own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Users can update their own profile
create policy "users: update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Family members can read each other's profiles
-- (needed to show member list, avatars in feed, etc.)
create policy "family: read member profiles"
  on public.profiles for select
  using (
    id in (
      select fm.user_id
      from public.family_members fm
      where fm.group_id in (
        select group_id from public.family_members
        where user_id = auth.uid()
      )
    )
  );

-- ----------------------------------------------------------------
-- Trigger: auto-create profile on auth.users insert
-- ----------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------
-- Trigger: keep updated_at current
-- ----------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();
