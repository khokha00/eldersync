// src/app/(elder)/_layout.tsx
// Bottom tab navigator for the parent interface.
// Only 3 tabs, large touch targets, maximum simplicity.

import { Tabs } from 'expo-router'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, FontFamily, FontSize } from '@/constants/theme'

function ElderTabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={tab.wrap}>
      <Text style={tab.emoji}>{emoji}</Text>
      <Text style={[tab.label, focused && tab.labelActive]}>{label}</Text>
      {focused && <View style={tab.dot} />}
    </View>
  )
}

const tab = StyleSheet.create({
  wrap:        { alignItems: 'center', gap: 3, paddingTop: 4 },
  emoji:       { fontSize: 24 },
  label:       { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateL },
  labelActive: { fontFamily: FontFamily.bodyMed, color: Colors.sage },
  dot:         { width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.sage, marginTop: 1 },
})

export default function ElderLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.border,
          borderTopWidth: 0.5,
          height: 80,   // Extra tall for elderly users — easier to tap
          paddingBottom: 14,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ focused }) => (
            <ElderTabIcon emoji="🏠" label="Home" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="today"
        options={{
          tabBarIcon: ({ focused }) => (
            <ElderTabIcon emoji="📅" label="Today" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="call"
        options={{
          tabBarIcon: ({ focused }) => (
            <ElderTabIcon emoji="📞" label="Call" focused={focused} />
          ),
        }}
      />
    </Tabs>
  )
}
