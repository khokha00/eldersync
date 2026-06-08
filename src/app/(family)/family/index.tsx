// src/app/(family)/family/index.tsx
// Family members screen — shows all linked members, their roles,
// the invite code for sharing, and settings.

import { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Share, Alert, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'
import type { FamilyMember, MemberRole } from '@/types'

const ROLE_META: Record<MemberRole, { label: string; bgColor: string; textColor: string; desc: string }> = {
  admin:     { label: 'Admin',     bgColor: Colors.sagePale,  textColor: Colors.sage,     desc: 'Can manage everything' },
  caregiver: { label: 'Caregiver', bgColor: Colors.warmPale,  textColor: Colors.warmDeep, desc: 'Can log events & edit calendar' },
  viewer:    { label: 'Viewer',    bgColor: Colors.slateU,    textColor: Colors.slateM,   desc: 'Can view feed & calendar' },
  parent:    { label: 'Parent',    bgColor: Colors.sagePale,  textColor: Colors.sage,     desc: 'Uses the big button interface' },
}

const AVATAR_COLORS = [
  { bg: Colors.sagePale,  text: Colors.sage     },
  { bg: Colors.bluePale,  text: Colors.blue     },
  { bg: Colors.warmPale,  text: Colors.warmDeep },
  { bg: Colors.redPale,   text: Colors.red      },
  { bg: Colors.slateU,    text: Colors.slateM   },
]

function MemberCard({
  member,
  isCurrentUser,
  isAdmin,
  onChangeRole,
  onRemove,
}: {
  member: FamilyMember & { profile?: any }
  isCurrentUser: boolean
  isAdmin: boolean
  onChangeRole: (id: string, role: MemberRole) => void
  onRemove: (id: string, name: string) => void
}) {
  const name = member.profile?.full_name ?? 'Family member'
  const initial = name[0]?.toUpperCase() ?? '?'
  const roleMeta = ROLE_META[member.role]
  const avatarColor = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]

  return (
    <View style={card.wrap}>
      <View style={[card.avatar, { backgroundColor: avatarColor.bg }]}>
        <Text style={[card.avatarText, { color: avatarColor.text }]}>{initial}</Text>
      </View>
      <View style={card.info}>
        <View style={card.nameRow}>
          <Text style={card.name}>{name}</Text>
          {isCurrentUser && <Text style={card.you}> (you)</Text>}
        </View>
        <Text style={card.roleDesc}>{roleMeta.desc}</Text>
      </View>
      <View style={card.right}>
        <View style={[card.badge, { backgroundColor: roleMeta.bgColor }]}>
          <Text style={[card.badgeText, { color: roleMeta.textColor }]}>{roleMeta.label}</Text>
        </View>
        {isAdmin && !isCurrentUser && member.role !== 'parent' && (
          <TouchableOpacity
            onPress={() => onRemove(member.id, name)}
            style={card.removeBtn}
          >
            <Text style={card.removeText}>Remove</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const card = StyleSheet.create({
  wrap:       { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm, borderWidth: 0.5, borderColor: Colors.border },
  avatar:     { width: 42, height: 42, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontFamily: FontFamily.display, fontSize: FontSize.lg },
  info:       { flex: 1 },
  nameRow:    { flexDirection: 'row', alignItems: 'center' },
  name:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.slate },
  you:        { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateL },
  roleDesc:   { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateM, marginTop: 2 },
  right:      { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  badge:      { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  badgeText:  { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs },
  removeBtn:  { paddingHorizontal: 6, paddingVertical: 2 },
  removeText: { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.red },
})

export default function FamilyScreen() {
  const { session, profile, group, signOut } = useAuthStore()
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  const isAdmin = session?.member_role === 'admin'
  const inviteCode = group?.invite_code ?? '--------'
  const spotsLeft = 5 - members.length

  const loadMembers = useCallback(async () => {
    if (!session) return
    const { data, error } = await supabase
      .from('family_members')
      .select('*, profile:profiles(id, full_name, avatar_url, role)')
      .eq('group_id', session.group_id)
      .order('joined_at', { ascending: true })

    if (!error) setMembers(data ?? [])
  }, [session?.group_id])

  useEffect(() => { loadMembers() }, [loadMembers])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadMembers()
    setIsRefreshing(false)
  }

  const handleShareInvite = async () => {
    try {
      await Share.share({
        message: `Join our family on ElderSync!\n\nInvite code: ${inviteCode}\n\nDownload ElderSync and enter this code to join.`,
      })
    } catch {}
  }

  const handleRemoveMember = (memberId: string, name: string) => {
    Alert.alert(
      `Remove ${name}?`,
      'They will lose access to the family group.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await supabase.from('family_members').delete().eq('id', memberId)
            loadMembers()
          },
        },
      ]
    )
  }

  const handleSignOut = () => {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: signOut },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={Colors.sage} />}
      >
        <Text style={styles.screenTitle}>Family</Text>

        {/* Group info */}
        <View style={styles.groupCard}>
          <Text style={styles.groupName}>{group?.name ?? 'Your family'}</Text>
          <Text style={styles.groupSub}>{members.length} of 5 members · {spotsLeft} spot{spotsLeft !== 1 ? 's' : ''} left</Text>
          <View style={styles.trialBadge}>
            <Text style={styles.trialText}>
              {group?.subscription_status === 'active' ? '✅ Active subscription' : '🕐 Free trial'}
            </Text>
          </View>
        </View>

        {/* Members */}
        <Text style={styles.sectionLabel}>Members</Text>
        {members.map(member => (
          <MemberCard
            key={member.id}
            member={member as any}
            isCurrentUser={member.user_id === session?.user_id}
            isAdmin={isAdmin}
            onChangeRole={() => {}}
            onRemove={handleRemoveMember}
          />
        ))}

        {/* Invite */}
        {spotsLeft > 0 && (
          <>
            <Text style={styles.sectionLabel}>Invite a family member</Text>
            <View style={styles.inviteCard}>
              <Text style={styles.inviteCodeLabel}>Invite code</Text>
              <Text style={styles.inviteCode}>{inviteCode}</Text>
              <TouchableOpacity style={styles.shareBtn} onPress={handleShareInvite}>
                <Text style={styles.shareBtnText}>📤  Share invite code</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Subscription */}
        <Text style={styles.sectionLabel}>Subscription</Text>
        <View style={styles.subCard}>
          <View style={styles.subRow}>
            <Text style={styles.subKey}>Plan</Text>
            <Text style={styles.subVal}>Family · $9.99/month</Text>
          </View>
          <View style={styles.subRow}>
            <Text style={styles.subKey}>Status</Text>
            <Text style={[styles.subVal, { color: Colors.sage }]}>
              {group?.subscription_status === 'active' ? 'Active' : 'Trial'}
            </Text>
          </View>
          <View style={styles.subRow}>
            <Text style={styles.subKey}>Members</Text>
            <Text style={styles.subVal}>Up to 5</Text>
          </View>
        </View>

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: Colors.paper },
  list:           { padding: Spacing.lg, paddingBottom: 100 },
  screenTitle:    { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.lg },
  groupCard:      { backgroundColor: Colors.sageUltra, borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.lg, borderWidth: 1, borderColor: Colors.sagePale },
  groupName:      { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.slate, marginBottom: 4 },
  groupSub:       { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM, marginBottom: Spacing.sm },
  trialBadge:     { alignSelf: 'flex-start', backgroundColor: Colors.white, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 0.5, borderColor: Colors.border },
  trialText:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateM },
  sectionLabel:   { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm, marginTop: Spacing.md },
  inviteCard:     { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.lg, alignItems: 'center', borderWidth: 0.5, borderColor: Colors.border, marginBottom: Spacing.sm },
  inviteCodeLabel:{ fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  inviteCode:     { fontFamily: FontFamily.bodyMed, fontSize: 28, color: Colors.slate, letterSpacing: 5, marginBottom: Spacing.md },
  shareBtn:       { backgroundColor: Colors.sagePale, borderRadius: Radius.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  shareBtnText:   { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.sage },
  subCard:        { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 0.5, borderColor: Colors.border },
  subRow:         { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5, borderColor: Colors.border },
  subKey:         { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM },
  subVal:         { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.slate },
  signOutBtn:     { marginTop: Spacing.xl, padding: Spacing.md, alignItems: 'center', borderRadius: Radius.sm, borderWidth: 0.5, borderColor: Colors.redPale },
  signOutText:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.red },
})
