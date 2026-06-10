// lib/supabase.ts
// Supabase client singleton.
// Uses SecureStore for session persistence so JWTs survive app restarts.
// Handles magic link deep link token exchange via Expo Linking.

import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { AppState } from 'react-native'

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

// SecureStore adapter for Supabase Auth session persistence.
const SecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(key)
    } catch {
      return null
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(key, value)
    } catch {
      console.warn('[SecureStore] setItem failed for key:', key)
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key)
    } catch {}
  },
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: SecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // We handle the deep link manually below
  },
})

// ── Deep link handler for magic link sign-in ───────────────────────────────
// When the user taps the magic link email, the app reopens via
// eldersync://auth/callback#access_token=...&refresh_token=...
// We extract the tokens and pass them to Supabase manually.

export function handleAuthDeepLink(url: string) {
  if (!url) return

  // Extract the fragment (#) or query (?) portion of the URL
  const fragment = url.split('#')[1] ?? url.split('?')[1]
  if (!fragment) return

  const params = new URLSearchParams(fragment)
  const accessToken  = params.get('access_token')
  const refreshToken = params.get('refresh_token')

  if (accessToken && refreshToken) {
    supabase.auth.setSession({
      access_token:  accessToken,
      refresh_token: refreshToken,
    })
  }
}

// Auto-refresh token when app returns to foreground
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh()
  } else {
    supabase.auth.stopAutoRefresh()
  }
})