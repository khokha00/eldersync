-- ============================================================
-- Migration 002 — family_groups + family_members
-- ============================================================

-- ----------------------------------------------------------------
-- family_groups
-- The central unit. Everything in the app belongs to a group.
-- One group = one parent + up to 5 family members.
-- ----------------------------------------------------------------
create table public.family_groups (
  id                       uuid primary key default gen_random_uuid(),
  name                     text not null,               -- e.g. "The Chen Family"
  invite_code              text not null unique,         -- 8-char code for joining
  stripe_customer_id       text,
  stripe_subscription_id   text,
  -- 'trialing' | 'active' | 'past_due' | 'canceled'
  subscription_status      text not null default 'trialing'
                             check (subscription_status in (
                               'trialing', 'active', 'past_due', 'canceled'
                             )),
  trial_ends_at            timestamptz default (now() + interval '14 days'),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

alter table public.family_groups enable row level security;

-- Any authenticated user can create a group (becomes admin automatically)
-- NOTE: does not reference family_members, so safe to define here
create policy "group: authenticated can create"
  on public.family_groups for insert
  with check (auth.uid() is not null);

create trigger family_groups_updated_at
  before update on public.family_groups
  for each row execute procedure public.set_updated_at();

-- ----------------------------------------------------------------
-- family_members
-- Join table between profiles and family_groups.
-- role: 'admin' | 'caregiver' | 'viewer' | 'parent'
-- ----------------------------------------------------------------
create table public.family_members (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.family_groups(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null default 'viewer'
                check (role in ('admin', 'caregiver', 'viewer', 'parent')),
  joined_at   timestamptz not null default now(),
  unique (group_id, user_id)
);

alter table public.family_members enable row level security;

-- ----------------------------------------------------------------
-- family_groups policies (moved here — reference family_members)
-- ----------------------------------------------------------------

-- Only members of this group can read it
create policy "group: members can read"
  on public.family_groups for select
  using (
    id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Only admins can update group settings
create policy "group: admins can update"
  on public.family_groups for update
  using (
    id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

-- ----------------------------------------------------------------
-- family_members policies
-- ----------------------------------------------------------------

-- Members can see all other members in their group
create policy "members: read group members"
  on public.family_members for select
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Admins can insert new members (used when someone joins via invite code)
create policy "members: admins can insert"
  on public.family_members for insert
  with check (
    -- Either this is the user inserting themselves (joining via invite)
    user_id = auth.uid()
    or
    -- Or an admin is adding them
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

-- Admins can update roles
create policy "members: admins can update"
  on public.family_members for update
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

-- Admins can remove members (or members can remove themselves)
create policy "members: admins can delete or self-remove"
  on public.family_members for delete
  using (
    user_id = auth.uid()
    or
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

-- ----------------------------------------------------------------
-- profiles policy (moved from migration 001 — requires family_members)
-- Family members can read each other's profiles
-- (needed to show member list, avatars in feed, etc.)
-- ----------------------------------------------------------------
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
-- Function: create group + make creator admin in one transaction
-- Called from the app after sign-up when user creates a new family.
-- ----------------------------------------------------------------
create or replace function public.create_family_group(
  p_name        text,
  p_invite_code text
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_group_id uuid;
begin
  insert into public.family_groups (name, invite_code)
  values (p_name, p_invite_code)
  returning id into v_group_id;

  insert into public.family_members (group_id, user_id, role)
  values (v_group_id, auth.uid(), 'admin');

  return v_group_id;
end;
$$;

-- ----------------------------------------------------------------
-- Function: join group via invite code
-- ----------------------------------------------------------------
create or replace function public.join_family_group(
  p_invite_code text
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_group_id uuid;
  v_count    int;
begin
  select id into v_group_id
  from public.family_groups
  where invite_code = p_invite_code;

  if v_group_id is null then
    raise exception 'Invalid invite code';
  end if;

  -- Enforce max 5 members per group (business rule)
  select count(*) into v_count
  from public.family_members
  where group_id = v_group_id;

  if v_count >= 5 then
    raise exception 'Group is full (max 5 members)';
  end if;

  insert into public.family_members (group_id, user_id, role)
  values (v_group_id, auth.uid(), 'viewer')
  on conflict (group_id, user_id) do nothing;

  return v_group_id;
end;
$$;