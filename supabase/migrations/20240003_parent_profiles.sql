-- ============================================================
-- Migration 003 — parent_profiles
-- ============================================================

-- ----------------------------------------------------------------
-- parent_profiles
-- One per family_group. Stores the parent's display config
-- including the customisable big button labels.
-- Separate from profiles so family admins can edit it
-- without touching auth.users.
-- ----------------------------------------------------------------
create table public.parent_profiles (
  id              uuid primary key default gen_random_uuid(),
  group_id        uuid not null unique references public.family_groups(id) on delete cascade,
  user_id         uuid references public.profiles(id) on delete set null,
  display_name    text not null default 'Dad',       -- shown on parent greeting screen
  avatar_url      text,

  -- button_config: array of up to 4 big button definitions
  -- Each button: { id, label, sub_label, event_type, color, icon }
  -- Stored as JSONB so the family can customise without schema changes.
  -- Default covers the 4 most common actions.
  button_config   jsonb not null default '[
    {
      "id": "btn_meds_morning",
      "label": "Took morning meds",
      "sub_label": "Tap to log",
      "event_type": "med_taken",
      "color": "green",
      "icon": "pill",
      "requires_confirm": true
    },
    {
      "id": "btn_groceries",
      "label": "Need groceries",
      "sub_label": "Send request to family",
      "event_type": "need_groceries",
      "color": "warm",
      "icon": "shopping-cart",
      "requires_confirm": true
    },
    {
      "id": "btn_unwell",
      "label": "Feeling unwell",
      "sub_label": "Notify all family members",
      "event_type": "feeling_unwell",
      "color": "red",
      "icon": "alert-triangle",
      "requires_confirm": true
    },
    {
      "id": "btn_all_well",
      "label": "All is well today",
      "sub_label": "Let family know you''re fine",
      "event_type": "all_is_well",
      "color": "slate",
      "icon": "mood-smile",
      "requires_confirm": false
    }
  ]'::jsonb,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.parent_profiles enable row level security;

-- Any group member can read the parent profile
create policy "parent_profile: members can read"
  on public.parent_profiles for select
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
    )
  );

-- Admins and caregivers can insert/update the parent profile
create policy "parent_profile: admins and caregivers can write"
  on public.parent_profiles for insert
  with check (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
        and role in ('admin', 'caregiver')
    )
  );

create policy "parent_profile: admins and caregivers can update"
  on public.parent_profiles for update
  using (
    group_id in (
      select group_id from public.family_members
      where user_id = auth.uid()
        and role in ('admin', 'caregiver')
    )
  );

create trigger parent_profiles_updated_at
  before update on public.parent_profiles
  for each row execute procedure public.set_updated_at();
