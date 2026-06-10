// src/app/_layout.tsx
// Root layout: loads fonts, initializes auth, handles routing.
// Listens for magic link deep links and exchanges tokens.

import { useEffect } from 'react'
import { router, SplashScreen, Stack } from 'expo-router'
import { useFonts } from 'expo-font'
import * as Linking from 'expo-linking'
import NetInfo from '@react-native-community/netinfo'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { StyleSheet } from 'react-native'
import { useAuthStore } from '@/stores/authStore'
import { useEventsStore } from '@/stores/eventsStore'
import { handleAuthDeepLink } from '@/lib/supabase'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const { initialize, session, profile, isInitialized } = useAuthStore()
  const { loadQueue, flushQueue } = useEventsStore()

  const [fontsLoaded] = useFonts({
    DMSerifDisplay:   require('../../assets/fonts/DMSerifDisplay-Regular.ttf'),
    DMSans:           require('../../assets/fonts/DMSans-Regular.ttf'),
    DMSans_500Medium: require('../../assets/fonts/DMSans-Medium.ttf'),
  })

  // 1. Initialize auth on mount
  useEffect(() => {
    initialize()
    loadQueue()
  }, [])

  // 2. Listen for incoming deep links (magic link email callback)
  useEffect(() => {
    // Handle deep link if app was opened from a cold start via magic link
    Linking.getInitialURL().then((url) => {
      if (url) handleAuthDeepLink(url)
    })

    // Handle deep link if app was already open (foreground)
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleAuthDeepLink(url)
    })

    return () => sub.remove()
  }, [])

  // 3. Flush offline queue when network returns
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && session) {
        flushQueue(session.group_id, session.user_id)
      }
    })
    return unsubscribe
  }, [session])

  // 4. Route once auth + fonts are ready
  useEffect(() => {
    if (!isInitialized || !fontsLoaded) return

    SplashScreen.hideAsync()

    if (!session || !profile) {
      router.replace('/(auth)/welcome')
      return
    }

    if (!session.group_id) {
      router.replace('/(auth)/onboarding')
      return
    }

    if (profile.role === 'parent') {
      router.replace('/(elder)/home')
    } else {
      router.replace('/(family)/feed')
    }
  }, [isInitialized, fontsLoaded, session, profile])

  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)"   options={{ headerShown: false }} />
        <Stack.Screen name="(elder)"  options={{ headerShown: false }} />
        <Stack.Screen name="(family)" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
})