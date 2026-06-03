-- ============================================================
-- Migration 005 — medications + calendar_events
-- ============================================================

-- ----------------------------------------------------------------
-- medications
-- The medication list for a family group.
-- schedule_times is a JSONB array of HH:MM strings.
-- e.g. ["08:00", "20:00"] for morning and evening doses.
-- ----------------------------------------------------------------
create table public.medications (
  id              uuid primary key default gen_random_uuid(),
  group_id        uuid not null references public.family_groups(id) on delete cascade,
  name            text not null,          -- e.g. "Metformin"
  dosage          text,                   -- e.g. "500mg"
  instructions    text,                   -- e.g. "Take with food"

  -- Array of "HH:MM" schedule times (UTC)
  -- The app converts to local time for display and reminders
  schedule_times  jsonb not null default '[]'::jsonb,

  -- Whether to push a reminder to the parent device at each schedule time
  push_reminders  boolean not null default true,

  active          boolean not null default true,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index medications_group
  on public.medications (group_id)
  where active = true;

alter table public.medications enable row level security;

create policy "medications: members can read"
  on public.medications for select
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

create policy "medications: admins and caregivers can write"
  on public.medications for insert
  with check (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
        and role in ('admin', 'caregiver')
    )
  );

create policy "medications: admins and caregivers can update"
  on public.medications for update
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
        and role in ('admin', 'caregiver')
    )
  );

create trigger medications_updated_at
  before update on public.medications
  for each row execute procedure public.set_updated_at();


-- ----------------------------------------------------------------
-- calendar_events
-- Shared family calendar. Doctor appointments, visits,
-- medication refill dates, caregiver shifts.
-- ----------------------------------------------------------------
create table public.calendar_events (
  id              uuid primary key default gen_random_uuid(),
  group_id        uuid not null references public.family_groups(id) on delete cascade,

  title           text not null,
  notes           text,
  location        text,

  event_at        timestamptz not null,
  duration_mins   int not null default 60,

  -- Which family member is responsible for this event
  -- (e.g. Sara is driving Dad to the cardiologist)
  assigned_to     uuid references public.profiles(id) on delete set null,

  -- Optional link back to a medication (for refill reminders)
  medication_id   uuid references public.medications(id) on delete set null,

  -- 'appointment' | 'visit' | 'medication' | 'task' | 'other'
  event_category  text not null default 'appointment'
                    check (event_category in (
                      'appointment', 'visit', 'medication', 'task', 'other'
                    )),

  completed       boolean not null default false,
  completed_at    timestamptz,

  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Index for calendar range queries
create index calendar_events_group_date
  on public.calendar_events (group_id, event_at);

-- Index for assigned-to queries (family member's upcoming tasks)
create index calendar_events_assigned
  on public.calendar_events (assigned_to, event_at)
  where completed = false;

alter table public.calendar_events enable row level security;

create policy "calendar: members can read"
  on public.calendar_events for select
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Any group member can create calendar events
create policy "calendar: members can insert"
  on public.calendar_events for insert
  with check (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Creator, assigned person, and admins can update
create policy "calendar: creator or assigned or admin can update"
  on public.calendar_events for update
  using (
    created_by = auth.uid()
    or assigned_to = auth.uid()
    or group_id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

-- Creator and admins can delete
create policy "calendar: creator or admin can delete"
  on public.calendar_events for delete
  using (
    created_by = auth.uid()
    or group_id in (
      select group_id from public.family_members
      where user_id = auth.uid() and role = 'admin'
    )
  );

create trigger calendar_events_updated_at
  before update on public.calendar_events
  for each row execute procedure public.set_updated_at();

-- ----------------------------------------------------------------
-- Trigger: when a calendar_event is inserted, write a
-- calendar_added event to the events feed automatically.
-- ----------------------------------------------------------------
create or replace function public.log_calendar_event_created()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.events (
    group_id,
    actor_id,
    event_type,
    title,
    metadata
  ) values (
    new.group_id,
    new.created_by,
    'calendar_added',
    'Appointment added: ' || new.title,
    jsonb_build_object(
      'calendar_event_id', new.id,
      'event_title',       new.title,
      'event_at',          new.event_at,
      'assigned_to',       new.assigned_to
    )
  );
  return new;
end;
$$;

create trigger calendar_event_created_log
  after insert on public.calendar_events
  for each row execute procedure public.log_calendar_event_created();
