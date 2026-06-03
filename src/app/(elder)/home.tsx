// app/(elder)/home.tsx
// The parent's big button home screen.
// This is the most important screen in the entire app.
// Design rules: min 72px button height, 20px+ font, one confirmation tap.

import { useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Modal, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { format } from 'date-fns'
import { useAuthStore } from '@/stores/authStore'
import { useEventsStore } from '@/stores/eventsStore'
import { Colors, FontFamily, FontSize, Spacing, Radius, ButtonColorMap, ELDER_BUTTON_MIN_HEIGHT } from '@/constants/theme'
import type { BigButtonConfig } from '@/types'

export default function ElderHomeScreen() {
  const { profile, session } = useAuthStore()
  const { events, loadFeed, logEvent, subscribeRealtime, unsubscribeRealtime } = useEventsStore()

  const [pendingButton, setPendingButton] = useState<BigButtonConfig | null>(null)
  const [isLogging, setIsLogging] = useState(false)

  // Hardcoded default buttons — in production these come from
  // parent_profiles.button_config loaded via a hook
  const buttons: BigButtonConfig[] = [
    { id: 'meds',       label: 'Took morning meds',       sub_label: 'Tap to log',                event_type: 'med_taken',       color: 'green', icon: '💊', requires_confirm: true },
    { id: 'groceries',  label: 'Need groceries',           sub_label: 'Send request to family',    event_type: 'need_groceries',  color: 'warm',  icon: '🛒', requires_confirm: true },
    { id: 'unwell',     label: 'Feeling unwell',           sub_label: 'Notify all family members', event_type: 'feeling_unwell',  color: 'red',   icon: '🤒', requires_confirm: true },
    { id: 'all_well',   label: 'All is well today',        sub_label: "Let family know you're fine", event_type: 'all_is_well',   color: 'slate', icon: '😊', requires_confirm: false },
  ]

  const lastEvent = events[0] ?? null
  const today = format(new Date(), 'EEEE, MMMM d')
  const greeting = getGreeting()
  const parentName = profile?.full_name?.split(' ')[0] ?? 'Harold'

  useEffect(() => {
    if (!session) return
    loadFeed(session.group_id)
    subscribeRealtime(session.group_id)
    return () => unsubscribeRealtime()
  }, [session?.group_id])

  const handleButtonPress = async (btn: BigButtonConfig) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    if (btn.requires_confirm) {
      setPendingButton(btn)
    } else {
      await doLog(btn)
    }
  }

  const doLog = async (btn: BigButtonConfig) => {
    if (!session) return
    setIsLogging(true)
    try {
      await logEvent({
        groupId:    session.group_id,
        actorId:    session.user_id,
        eventType:  btn.event_type,
        title:      btn.label,
        needsAction: btn.event_type === 'need_groceries' || btn.event_type === 'feeling_unwell',
      })
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLogging(false)
      setPendingButton(null)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.dateText}>{today}</Text>
          <Text style={styles.greeting}>{greeting},{'\n'}{parentName}</Text>
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Family is watching over you</Text>
          </View>
        </View>

        {/* Big buttons */}
        <Text style={styles.sectionLabel}>How are you doing?</Text>
        {buttons.map((btn) => {
          const colorSet = ButtonColorMap[btn.color]
          return (
            <TouchableOpacity
              key={btn.id}
              style={[styles.bigBtn, { backgroundColor: colorSet.background }]}
              onPress={() => handleButtonPress(btn)}
              activeOpacity={0.85}
            >
              <View style={[styles.btnIcon, { backgroundColor: colorSet.iconBg }]}>
                <Text style={styles.btnEmoji}>{btn.icon}</Text>
              </View>
              <View style={styles.btnTextCol}>
                <Text style={[styles.btnLabel, { color: colorSet.text }]}>{btn.label}</Text>
                <Text style={[styles.btnSub, { color: colorSet.text }]}>{btn.sub_label}</Text>
              </View>
              <Text style={[styles.btnArrow, { color: colorSet.text }]}>›</Text>
            </TouchableOpacity>
          )
        })}

        {/* Last logged */}
        {lastEvent && (
          <View style={styles.lastLog}>
            <Text style={styles.lastLogLabel}>Last logged</Text>
            <View style={styles.lastLogRow}>
              <View style={styles.lastLogDot} />
              <Text style={styles.lastLogText} numberOfLines={1}>{lastEvent.title}</Text>
              <Text style={styles.lastLogTime}>{format(new Date(lastEvent.created_at), 'h:mm a')}</Text>
            </View>
          </View>
        )}

      </ScrollView>

      {/* Confirmation modal */}
      <Modal visible={!!pendingButton} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {pendingButton?.label}?
            </Text>
            <Text style={styles.sheetBody}>
              This will be logged and your family will see it.
            </Text>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => pendingButton && doLog(pendingButton)}
              disabled={isLogging}
            >
              {isLogging
                ? <ActivityIndicator color={Colors.white} />
                : <Text style={styles.confirmBtnText}>Yes, send to family</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setPendingButton(null)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const styles = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: Colors.paper },
  scroll:         { padding: Spacing.lg, paddingBottom: Spacing.xl },
  header:         { marginBottom: Spacing.xl },
  dateText:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  greeting:       { fontFamily: FontFamily.display, fontSize: FontSize.elderGreet, color: Colors.slate, lineHeight: 38, marginBottom: Spacing.sm },
  statusPill:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.sageUltra, borderRadius: Radius.full, paddingVertical: 6, paddingHorizontal: 12, alignSelf: 'flex-start', borderWidth: 0.5, borderColor: Colors.sagePale },
  statusDot:      { width: 7, height: 7, borderRadius: Radius.full, backgroundColor: Colors.sageLight },
  statusText:     { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.sage },
  sectionLabel:   { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  bigBtn:         {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    padding: Spacing.md, borderRadius: Radius.md,
    minHeight: ELDER_BUTTON_MIN_HEIGHT, marginBottom: Spacing.sm,
  },
  btnIcon:        { width: 48, height: 48, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  btnEmoji:       { fontSize: 22 },
  btnTextCol:     { flex: 1 },
  btnLabel:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, lineHeight: 24 },
  btnSub:         { fontFamily: FontFamily.body, fontSize: FontSize.sm, marginTop: 2, opacity: 0.7 },
  btnArrow:       { fontSize: 24, opacity: 0.4 },
  lastLog:        { backgroundColor: Colors.white, borderRadius: Radius.sm, padding: Spacing.md, marginTop: Spacing.md, borderWidth: 0.5, borderColor: Colors.border },
  lastLogLabel:   { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 8 },
  lastLogRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lastLogDot:     { width: 8, height: 8, borderRadius: Radius.full, backgroundColor: Colors.sageLight },
  lastLogText:    { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM, flex: 1 },
  lastLogTime:    { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateL },
  overlay:        { flex: 1, backgroundColor: 'rgba(27,42,59,0.5)', justifyContent: 'flex-end', padding: Spacing.md },
  sheet:          { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg },
  sheetTitle:     { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.slate, marginBottom: 6 },
  sheetBody:      { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, lineHeight: 22, marginBottom: Spacing.lg },
  confirmBtn:     { backgroundColor: Colors.sage, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginBottom: Spacing.sm },
  confirmBtnText: { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
  cancelBtn:      { padding: Spacing.sm, alignItems: 'center' },
  cancelText:     { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM },
})
