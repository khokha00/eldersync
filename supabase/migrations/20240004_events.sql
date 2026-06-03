-- ============================================================
-- Migration 004 — events
-- ============================================================

-- ----------------------------------------------------------------
-- events
-- The append-only activity log. Every button tap, visit log,
-- and calendar action writes a row here. Never deleted.
-- This table drives: the family feed, push notifications,
-- the parent status card, and the medication streak counter.
-- ----------------------------------------------------------------
create table public.events (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.family_groups(id) on delete cascade,
  actor_id      uuid references public.profiles(id) on delete set null,

  -- Core event classification
  -- Values: med_taken | need_groceries | feeling_unwell | all_is_well
  --         visit_logged | calendar_added | calendar_updated
  --         member_joined | note_added
  event_type    text not null,

  -- Human-readable title shown in the feed
  -- e.g. "Morning meds taken", "Sara logged physio visit"
  title         text not null,

  -- Flexible payload for event-specific data
  -- med_taken:      { medication_name, scheduled_time }
  -- visit_logged:   { visit_type, notes }
  -- calendar_added: { calendar_event_id, event_title, event_at }
  -- feeling_unwell: { notes }
  metadata      jsonb not null default '{}'::jsonb,

  -- Flags an event that requires a family member to act on it
  -- e.g. need_groceries sets this true until someone marks it resolved
  needs_action  boolean not null default false,
  resolved_at   timestamptz,
  resolved_by   uuid references public.profiles(id) on delete set null,

  -- Offline queue: client-generated UUID + created_at so we can
  -- detect and skip duplicates when the queue flushes
  client_id     text unique,   -- nanoid generated on device
  created_at    timestamptz not null default now()
);

-- Index for the feed query: latest events for a group
create index events_group_feed
  on public.events (group_id, created_at desc);

-- Index for the streak counter: meds for a group by date
create index events_group_type_date
  on public.events (group_id, event_type, created_at desc);

-- Index for unresolved actions
create index events_needs_action
  on public.events (group_id, needs_action)
  where needs_action = true;

alter table public.events enable row level security;

-- All group members can read events
create policy "events: members can read"
  on public.events for select
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Any group member can insert events
-- (parent taps button, family logs visit, etc.)
create policy "events: members can insert"
  on public.events for insert
  with check (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
    and actor_id = auth.uid()
  );

-- Only admins/caregivers can resolve events (mark needs_action = false)
create policy "events: admins and caregivers can update"
  on public.events for update
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
        and role in ('admin', 'caregiver')
    )
  );

-- ----------------------------------------------------------------
-- View: medication streak per group
-- Returns the current consecutive days the parent has logged
-- at least one med_taken event. Used in the family status card.
-- ----------------------------------------------------------------
create or replace view public.med_streak as
with daily_meds as (
  select
    group_id,
    date_trunc('day', created_at at time zone 'UTC') as day
  from public.events
  where event_type = 'med_taken'
  group by group_id, day
),
ranked as (
  select
    group_id,
    day,
    row_number() over (partition by group_id order by day desc) as rn,
    day - (row_number() over (partition by group_id order by day desc) * interval '1 day') as grp
  from daily_meds
),
streaks as (
  select group_id, grp, count(*) as streak_days
  from ranked
  group by group_id, grp
)
select
  group_id,
  max(streak_days) filter (
    where grp = (
      select grp from ranked r2
      where r2.group_id = streaks.group_id
      order by day desc limit 1
    )
  ) as current_streak
from streaks
group by group_id;
