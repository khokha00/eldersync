// src/app/(family)/_layout.tsx
// Bottom tab navigator for the family interface.
// Three tabs: Dashboard, Calendar, Family.

import { Tabs } from 'expo-router'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, FontFamily, FontSize } from '@/constants/theme'

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={tab.wrap}>
      <Text style={tab.emoji}>{emoji}</Text>
      <Text style={[tab.label, focused && tab.labelActive]}>{label}</Text>
      {focused && <View style={tab.dot} />}
    </View>
  )
}

const tab = StyleSheet.create({
  wrap:        { alignItems: 'center', gap: 2, paddingTop: 4 },
  emoji:       { fontSize: 20 },
  label:       { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateL },
  labelActive: { fontFamily: FontFamily.bodyMed, color: Colors.sage },
  dot:         { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.sage, marginTop: 1 },
})

export default function FamilyLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.border,
          borderTopWidth: 0.5,
          height: 72,
          paddingBottom: 12,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🏠" label="Dashboard" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📅" label="Calendar" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="family"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="👨‍👩‍👧" label="Family" focused={focused} />
          ),
        }}
      />
    </Tabs>
  )
}
