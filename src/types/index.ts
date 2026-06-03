// types/index.ts
// Central type definitions mirroring the Supabase schema.

// ─── Auth & Profiles ─────────────────────────────────────────────────────────

export type UserRole = 'parent' | 'family'
export type MemberRole = 'admin' | 'caregiver' | 'viewer' | 'parent'
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled'
export type EventCategory = 'appointment' | 'visit' | 'medication' | 'task' | 'other'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  push_token: string | null
  created_at: string
  updated_at: string
}

// ─── Family ──────────────────────────────────────────────────────────────────

export interface FamilyGroup {
  id: string
  name: string
  invite_code: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: SubscriptionStatus
  trial_ends_at: string | null
  created_at: string
  updated_at: string
}

export interface FamilyMember {
  id: string
  group_id: string
  user_id: string
  role: MemberRole
  joined_at: string
  // Joined from profiles
  profile?: Profile
}

// ─── Parent ───────────────────────────────────────────────────────────────────

export type ButtonColor = 'green' | 'warm' | 'red' | 'slate'

export interface BigButtonConfig {
  id: string
  label: string
  sub_label: string
  event_type: EventType
  color: ButtonColor
  icon: string
  requires_confirm: boolean
}

export interface ParentProfile {
  id: string
  group_id: string
  user_id: string | null
  display_name: string
  avatar_url: string | null
  button_config: BigButtonConfig[]
  created_at: string
  updated_at: string
}

// ─── Events ───────────────────────────────────────────────────────────────────

export type EventType =
  | 'med_taken'
  | 'need_groceries'
  | 'feeling_unwell'
  | 'all_is_well'
  | 'visit_logged'
  | 'calendar_added'
  | 'calendar_updated'
  | 'member_joined'
  | 'note_added'

export interface Event {
  id: string
  group_id: string
  actor_id: string | null
  event_type: EventType
  title: string
  metadata: Record<string, unknown>
  needs_action: boolean
  resolved_at: string | null
  resolved_by: string | null
  client_id: string | null
  created_at: string
  // Joined from profiles
  actor?: Profile
}

// ─── Medications ──────────────────────────────────────────────────────────────

export interface Medication {
  id: string
  group_id: string
  name: string
  dosage: string | null
  instructions: string | null
  schedule_times: string[]   // ["08:00", "20:00"]
  push_reminders: boolean
  active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

// ─── Calendar ─────────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string
  group_id: string
  title: string
  notes: string | null
  location: string | null
  event_at: string
  duration_mins: number
  assigned_to: string | null
  medication_id: string | null
  event_category: EventCategory
  completed: boolean
  completed_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  // Joined
  assigned_profile?: Profile
}

// ─── Offline Queue ────────────────────────────────────────────────────────────

export interface QueuedEvent {
  client_id: string
  group_id: string
  actor_id: string
  event_type: EventType
  title: string
  metadata: Record<string, unknown>
  needs_action: boolean
  queued_at: string   // ISO timestamp when it was tapped offline
}

// ─── App State ────────────────────────────────────────────────────────────────

export interface AppSession {
  user_id: string
  role: UserRole
  group_id: string
  member_role: MemberRole
}
