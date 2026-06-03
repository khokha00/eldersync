// stores/authStore.ts
// Global auth state using Zustand.
// Holds the session, profile, group membership, and routing state.
// All components read from here — no prop drilling.

import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Profile, FamilyGroup, MemberRole, UserRole, AppSession } from '@/types'

interface AuthState {
  // ── State ──────────────────────────────────────────────────────
  session: AppSession | null
  profile: Profile | null
  group: FamilyGroup | null
  memberRole: MemberRole | null
  isLoading: boolean
  isInitialized: boolean

  // ── Actions ────────────────────────────────────────────────────
  initialize: () => Promise<void>
  signInWithEmail: (email: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  setGroup: (group: FamilyGroup, memberRole: MemberRole) => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  group: null,
  memberRole: null,
  isLoading: false,
  isInitialized: false,

  // ── initialize ─────────────────────────────────────────────────
  // Called once on app mount. Restores session from SecureStore
  // and loads profile + group membership.
  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.user) {
        set({ isInitialized: true })
        return
      }

      await get().refreshProfile()
    } catch (err) {
      console.error('[authStore] initialize error:', err)
    } finally {
      set({ isInitialized: true })
    }

    // Listen for auth changes (magic link callback, token refresh, sign out)
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        await get().refreshProfile()
      }
      if (event === 'SIGNED_OUT') {
        set({ session: null, profile: null, group: null, memberRole: null })
      }
    })
  },

  // ── signInWithEmail ────────────────────────────────────────────
  signInWithEmail: async (email: string) => {
    set({ isLoading: true })
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: 'eldersync://auth/callback',
        },
      })
      return { error: error?.message ?? null }
    } finally {
      set({ isLoading: false })
    }
  },

  // ── signOut ────────────────────────────────────────────────────
  signOut: async () => {
    await supabase.auth.signOut()
    set({ session: null, profile: null, group: null, memberRole: null })
  },

  // ── refreshProfile ─────────────────────────────────────────────
  // Loads the current user's profile + group membership.
  // Called after sign-in and after onboarding steps.
  refreshProfile: async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Load profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      console.error('[authStore] profile load error:', profileError)
      return
    }

    // Load group membership
    const { data: membership } = await supabase
      .from('family_members')
      .select('group_id, role, family_groups(*)')
      .eq('user_id', user.id)
      .single()

    if (membership) {
      const group = membership.family_groups as unknown as FamilyGroup
      const memberRole = membership.role as MemberRole

      set({
        profile,
        group,
        memberRole,
        session: {
          user_id: user.id,
          role: profile.role as UserRole,
          group_id: membership.group_id,
          member_role: memberRole,
        },
      })
    } else {
      // User has no group yet — needs onboarding
      set({ profile, group: null, memberRole: null, session: null })
    }
  },

  // ── setGroup ───────────────────────────────────────────────────
  setGroup: (group: FamilyGroup, memberRole: MemberRole) => {
    const { profile } = get()
    if (!profile) return
    set({
      group,
      memberRole,
      session: {
        user_id: profile.id,
        role: profile.role as UserRole,
        group_id: group.id,
        member_role: memberRole,
      },
    })
  },
}))
