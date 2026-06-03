-- ============================================================
-- Migration 006 — Push notification trigger + seed data
-- ============================================================

-- ----------------------------------------------------------------
-- Trigger: fire push notifications when a critical event is inserted.
-- Calls the 'send-push' Supabase edge function asynchronously
-- using pg_net (built into Supabase).
-- ----------------------------------------------------------------

-- This trigger fires on every new event insert and calls
-- the edge function for event types that warrant a push.
create or replace function public.trigger_push_notification()
returns trigger
language plpgsql
security definer
as $$
declare
  v_push_types text[] := array[
    'feeling_unwell',
    'need_groceries',
    'med_taken',       -- only first of the day, handled in edge function
    'all_is_well'
  ];
begin
  -- Only notify for relevant event types
  if new.event_type = any(v_push_types) then
    perform net.http_post(
      url     := current_setting('app.edge_function_url') || '/send-push',
      headers := jsonb_build_object(
        'Content-Type',  'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key')
      ),
      body    := jsonb_build_object(
        'event_id',   new.id,
        'group_id',   new.group_id,
        'actor_id',   new.actor_id,
        'event_type', new.event_type,
        'title',      new.title
      )
    );
  end if;

  return new;
end;
$$;

create trigger events_push_notification
  after insert on public.events
  for each row execute procedure public.trigger_push_notification();


-- ----------------------------------------------------------------
-- Seed: development test group
-- Only runs in local / dev environment (check before applying prod).
-- Creates a test family with one parent and one admin member.
-- Use `supabase db seed` to run this separately in dev.
-- ----------------------------------------------------------------

-- NOTE: In production, users are created via Supabase Auth magic link.
-- This seed block is dev-only scaffolding.

-- Insert dev family group (skipped if already exists)
insert into public.family_groups (id, name, invite_code, subscription_status)
values (
  '00000000-0000-0000-0000-000000000001',
  'The Chen Family',
  'CHEN1234',
  'active'
) on conflict do nothing;

-- Insert some sample medications for the dev group
insert into public.medications (group_id, name, dosage, instructions, schedule_times)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'Metformin',
    '500mg',
    'Take with food',
    '["08:00", "20:00"]'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Lisinopril',
    '10mg',
    'Take in the morning',
    '["08:00"]'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Atorvastatin',
    '20mg',
    'Take at bedtime',
    '["21:00"]'::jsonb
  )
on conflict do nothing;
