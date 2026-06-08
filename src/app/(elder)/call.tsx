// src/app/(elder)/call.tsx
// Parent's call screen — large avatar buttons for each family member.
// One tap opens the phone dialer. No in-app calling needed.

import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'

const AVATAR_COLORS = [
  { bg: Colors.sagePale,  text: Colors.sage     },
  { bg: Colors.bluePale,  text: Colors.blue     },
  { bg: Colors.warmPale,  text: Colors.warmDeep },
  { bg: Colors.redPale,   text: Colors.red      },
]

export default function ElderCallScreen() {
  const { session } = useAuthStore()
  const [members, setMembers] = useState<any[]>([])

  useEffect(() => {
    if (!session) return
    const load = async () => {
      const { data } = await supabase
        .from('family_members')
        .select('*, profile:profiles(id, full_name, role)')
        .eq('group_id', session.group_id)
        .neq('role', 'parent')  // Don't show the parent themselves
        .order('joined_at', { ascending: true })

      setMembers(data ?? [])
    }
    load()
  }, [session?.group_id])

  const handleCall = (name: string) => {
    // In production: store phone numbers on profiles and call via Linking
    Alert.alert(
      `Call ${name}`,
      'Opening your phone dialer…',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: () => Linking.openURL('tel:'),
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Call family</Text>
        <Text style={styles.subtitle}>Tap a name to call</Text>

        <View style={styles.grid}>
          {members.map((member, i) => {
            const name = member.profile?.full_name ?? 'Family'
            const firstName = name.split(' ')[0]
            const initial = firstName[0]?.toUpperCase() ?? '?'
            const color = AVATAR_COLORS[i % AVATAR_COLORS.length]

            return (
              <TouchableOpacity
                key={member.id}
                style={styles.memberBtn}
                onPress={() => handleCall(firstName)}
                activeOpacity={0.8}
              >
                <View style={[styles.avatar, { backgroundColor: color.bg }]}>
                  <Text style={[styles.avatarText, { color: color.text }]}>{initial}</Text>
                </View>
                <Text style={styles.name}>{firstName}</Text>
                <View style={styles.callIcon}>
                  <Text style={styles.callEmoji}>📞</Text>
                </View>
              </TouchableOpacity>
            )
          })}
        </View>

        {members.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👨‍👩‍👧</Text>
            <Text style={styles.emptyText}>No family members yet</Text>
            <Text style={styles.emptySub}>Ask a family member to download ElderSync and join your group</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: Colors.paper },
  scroll:     { padding: Spacing.lg, paddingBottom: Spacing.xl },
  title:      { fontFamily: FontFamily.display, fontSize: FontSize.elderGreet, color: Colors.slate, marginBottom: 8, lineHeight: 36 },
  subtitle:   { fontFamily: FontFamily.body, fontSize: FontSize.elderBase, color: Colors.slateM, marginBottom: Spacing.xl },
  grid:       { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  memberBtn:  { width: '47%', backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center', borderWidth: 0.5, borderColor: Colors.border, gap: Spacing.sm },
  avatar:     { width: 72, height: 72, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FontFamily.display, fontSize: 32 },
  name:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, color: Colors.slate, textAlign: 'center' },
  callIcon:   { width: 40, height: 40, borderRadius: Radius.full, backgroundColor: Colors.sagePale, alignItems: 'center', justifyContent: 'center' },
  callEmoji:  { fontSize: 18 },
  empty:      { alignItems: 'center', paddingTop: Spacing.xl },
  emptyIcon:  { fontSize: 40, marginBottom: Spacing.md },
  emptyText:  { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, color: Colors.slate, textAlign: 'center', marginBottom: 8 },
  emptySub:   { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateL, textAlign: 'center', lineHeight: 22 },
})
