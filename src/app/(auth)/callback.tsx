// src/app/(auth)/callback.tsx
// Handles the magic link deep link when the user taps the email link.
// Supabase redirects to eldersync://auth/callback?access_token=...
// Expo Router catches it here, exchanges the token, then routes the user.

import { useEffect } from 'react'
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize } from '@/constants/theme'

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams()
  const { refreshProfile } = useAuthStore()

  useEffect(() => {
    handleCallback()
  }, [])

  const handleCallback = async () => {
    try {
      // Supabase passes the tokens in the URL hash/params
      // The Supabase client handles session exchange automatically
      // We just need to wait for the session to be set then redirect
      const { data: { session }, error } = await supabase.auth.getSession()

      if (error) throw error

      if (session) {
        await refreshProfile()
        // refreshProfile sets group — root layout will route correctly
        router.replace('/')
      } else {
        // No session yet — wait a moment and try again
        // (token exchange can take a moment on slow connections)
        setTimeout(async () => {
          await refreshProfile()
          router.replace('/')
        }, 1500)
      }
    } catch (err) {
      console.error('[callback] error:', err)
      router.replace('/(auth)/welcome')
    }
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.sage} />
      <Text style={styles.text}>Signing you in…</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.paper },
  text:      { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, marginTop: 16 },
})