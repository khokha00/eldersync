// src/app/(elder)/today.tsx
// Parent's read-only today screen.
// Shows today's appointments and medication times in large text.
// No editing — parents only see, never manage.

import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO, isAfter } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'
import type { CalendarEvent } from '@/types'

export default function ElderTodayScreen() {
  const { session } = useAuthStore()
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!session) return
    const loadToday = async () => {
      const start = new Date(); start.setHours(0, 0, 0, 0)
      const end = new Date(); end.setHours(23, 59, 59, 999)

      const { data } = await supabase
        .from('calendar_events')
        .select('*')
        .eq('group_id', session.group_id)
        .gte('event_at', start.toISOString())
        .lte('event_at', end.toISOString())
        .eq('completed', false)
        .order('event_at', { ascending: true })

      setEvents(data ?? [])
      setIsLoading(false)
    }
    loadToday()
  }, [session?.group_id])

  const now = new Date()
  const upcoming = events.filter(e => isAfter(parseISO(e.event_at), now))
  const past = events.filter(e => !isAfter(parseISO(e.event_at), now))

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.dateLabel}>{format(new Date(), 'EEEE, MMMM d')}</Text>
        <Text style={styles.title}>Today's schedule</Text>

        {isLoading && <ActivityIndicator color={Colors.sage} style={{ marginTop: Spacing.xl }} />}

        {!isLoading && events.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🌿</Text>
            <Text style={styles.emptyText}>Nothing scheduled for today</Text>
            <Text style={styles.emptySub}>Your family will add events here for you</Text>
          </View>
        )}

        {upcoming.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Coming up</Text>
            {upcoming.map(event => (
              <View key={event.id} style={styles.eventCard}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeH}>{format(parseISO(event.event_at), 'h:mm')}</Text>
                  <Text style={styles.timeAMPM}>{format(parseISO(event.event_at), 'a')}</Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  {event.notes && <Text style={styles.eventNotes}>{event.notes}</Text>}
                </View>
              </View>
            ))}
          </>
        )}

        {past.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Earlier today</Text>
            {past.map(event => (
              <View key={event.id} style={[styles.eventCard, styles.eventCardPast]}>
                <View style={styles.timeBlock}>
                  <Text style={[styles.timeH, styles.timePast]}>{format(parseISO(event.event_at), 'h:mm')}</Text>
                  <Text style={[styles.timeAMPM, styles.timePast]}>{format(parseISO(event.event_at), 'a')}</Text>
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.eventTitle, styles.eventTitlePast]}>{event.title}</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:            { flex: 1, backgroundColor: Colors.paper },
  scroll:          { padding: Spacing.lg, paddingBottom: Spacing.xl },
  dateLabel:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  title:           { fontFamily: FontFamily.display, fontSize: FontSize.elderGreet, color: Colors.slate, marginBottom: Spacing.lg, lineHeight: 36 },
  sectionLabel:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm, marginTop: Spacing.sm },
  eventCard:       { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm, borderWidth: 0.5, borderColor: Colors.sagePale, borderLeftWidth: 4, borderLeftColor: Colors.sageLight },
  eventCardPast:   { opacity: 0.5, borderLeftColor: Colors.border },
  timeBlock:       { alignItems: 'center', width: 48, flexShrink: 0 },
  timeH:           { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, color: Colors.sage },
  timeAMPM:        { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.sageLight },
  timePast:        { color: Colors.slateL },
  eventBody:       { flex: 1 },
  eventTitle:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, color: Colors.slate, lineHeight: 26 },
  eventTitlePast:  { color: Colors.slateL },
  eventNotes:      { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM, marginTop: 4 },
  empty:           { alignItems: 'center', paddingTop: Spacing.xl },
  emptyIcon:       { fontSize: 40, marginBottom: Spacing.md },
  emptyText:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.elderBase, color: Colors.slate, textAlign: 'center', marginBottom: 8 },
  emptySub:        { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateL, textAlign: 'center' },
})
