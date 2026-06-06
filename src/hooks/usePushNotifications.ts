// hooks/usePushNotifications.ts
// Registers the device for push notifications and saves the
// Expo push token to the user's profile in Supabase.
// Call this once from the family root layout after sign-in.

import { useEffect, useRef } from 'react'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'

// Push notifications disabled in Expo Go — enable in dev build
export function usePushNotifications() {
  return null
}


async function registerForPushNotifications(userId: string) {
  if (!Device.isDevice) {
    console.log('[push] skipping — not a physical device')
    return
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }

  if (finalStatus !== 'granted') {
    console.log('[push] permission denied')
    return
  }

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'ElderSync',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#52B788',
    })
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data
  console.log('[push] token:', token)

  // Save to Supabase — edge function reads this to send notifications
  await supabase
    .from('profiles')
    .update({ push_token: token })
    .eq('id', userId)
}
