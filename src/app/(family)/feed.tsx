// app/(family)/feed.tsx
// The family dashboard feed. Shows the parent status card at top
// and the real-time activity log below. Updates in <1s via Supabase Realtime.

import { useEffect, useCallback } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, isToday, isYesterday } from 'date-fns'
import { useAuthStore } from '@/stores/authStore'
import { useEventsStore } from '@/stores/eventsStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'
import type { Event } from '@/types'

// ── Event icon map ──────────────────────────────────────────────────────────

const EVENT_META: Record<string, { icon: string; bgColor: string; iconColor: string; label?: string }> = {
  med_taken:       { icon: '💊', bgColor: Colors.sagePale,  iconColor: Colors.sage    },
  need_groceries:  { icon: '🛒', bgColor: Colors.warmPale,  iconColor: Colors.warmDeep },
  feeling_unwell:  { icon: '🤒', bgColor: Colors.redPale,   iconColor: Colors.red      },
  all_is_well:     { icon: '😊', bgColor: Colors.sagePale,  iconColor: Colors.sage    },
  visit_logged:    { icon: '🏥', bgColor: Colors.sagePale,  iconColor: Colors.sage    },
  calendar_added:  { icon: '📅', bgColor: Colors.bluePale,  iconColor: Colors.blue    },
  calendar_updated:{ icon: '📅', bgColor: Colors.bluePale,  iconColor: Colors.blue    },
  member_joined:   { icon: '👋', bgColor: Colors.slateU,    iconColor: Colors.slateM  },
  default:         { icon: '•',  bgColor: Colors.slateU,    iconColor: Colors.slateM  },
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatEventTime(iso: string) {
  const d = new Date(iso)
  if (isToday(d))     return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

function groupEventsByDate(events: Event[]) {
  const groups: { title: string; data: Event[] }[] = []
  const map = new Map<string, Event[]>()

  for (const e of events) {
    const d = new Date(e.created_at)
    const key = isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'MMMM d')
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(e)
  }

  map.forEach((data, title) => groups.push({ title, data }))
  return groups
}

// ── Components ───────────────────────────────────────────────────────────────

function ParentStatusCard() {
  const { group } = useAuthStore()
  const { events } = useEventsStore()

  const lastMedEvent = events.find(e => e.event_type === 'med_taken')
  const lastEvent = events[0]

  // Simple streak: count consecutive days with med_taken
  const streak = (() => {
    const days = new Set<string>()
    for (const e of events) {
      if (e.event_type === 'med_taken') {
        days.add(format(new Date(e.created_at), 'yyyy-MM-dd'))
      }
    }
    return days.size
  })()

  const status = (() => {
    if (!lastEvent) return { label: 'No activity yet', color: Colors.slateL }
    if (lastEvent.event_type === 'feeling_unwell') return { label: 'Needs attention', color: Colors.red }
    if (lastEvent.event_type === 'need_groceries') return { label: 'Needs groceries', color: Colors.warmDeep }
    return { label: 'All good', color: Colors.sage }
  })()

  return (
    <View style={card.wrap}>
      <View style={card.top}>
        <View style={card.avatar}>
          <Text style={card.avatarText}>H</Text>
        </View>
        <View style={card.info}>
          <Text style={card.name}>Harold — Dad</Text>
          <Text style={card.lastSeen}>
            {lastEvent ? `Active ${formatEventTime(lastEvent.created_at)}` : 'No activity yet'}
          </Text>
        </View>
        <View style={[card.badge, { backgroundColor: Colors.sagePale }]}>
          <Text style={[card.badgeText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>
      <View style={card.stats}>
        <View style={card.stat}>
          <Text style={card.statVal}>{streak}</Text>
          <Text style={card.statLabel}>Meds streak</Text>
        </View>
        <View style={[card.stat, card.statBorder]}>
          <Text style={card.statVal}>
            {lastMedEvent ? format(new Date(lastMedEvent.created_at), 'h:mm a') : '—'}
          </Text>
          <Text style={card.statLabel}>Last meds</Text>
        </View>
        <View style={card.stat}>
          <Text style={card.statVal}>{events.filter(e => isToday(new Date(e.created_at))).length}</Text>
          <Text style={card.statLabel}>Today</Text>
        </View>
      </View>
    </View>
  )
}

const card = StyleSheet.create({
  wrap:       { backgroundColor: Colors.sageUltra, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: 'rgba(82,183,136,0.2)' },
  top:        { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  avatar:     { width: 40, height: 40, borderRadius: Radius.full, backgroundColor: Colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FontFamily.display, fontSize: FontSize.lg, color: Colors.white },
  info:       { flex: 1, marginLeft: Spacing.sm },
  name:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.sage },
  lastSeen:   { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.sageLight, marginTop: 2 },
  badge:      { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  badgeText:  { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs },
  stats:      { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: Radius.sm, overflow: 'hidden' },
  stat:       { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm },
  statBorder: { borderLeftWidth: 0.5, borderRightWidth: 0.5, borderColor: Colors.sagePale },
  statVal:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.lg, color: Colors.slate },
  statLabel:  { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateL, marginTop: 2 },
})

function EventRow({ event, onResolve }: { event: Event; onResolve: (id: string) => void }) {
  const meta = EVENT_META[event.event_type] ?? EVENT_META.default
  const actorName = event.actor?.full_name?.split(' ')[0] ?? 'Someone'

  return (
    <View style={row.wrap}>
      <View style={[row.icon, { backgroundColor: meta.bgColor }]}>
        <Text style={row.iconText}>{meta.icon}</Text>
      </View>
      <View style={row.body}>
        <View style={row.top}>
          <Text style={row.title} numberOfLines={2}>{event.title}</Text>
          <Text style={row.time}>{formatEventTime(event.created_at)}</Text>
        </View>
        <Text style={row.sub}>{actorName}</Text>
        {event.needs_action && !event.resolved_at && (
          <TouchableOpacity style={row.resolveBtn} onPress={() => onResolve(event.id)}>
            <Text style={row.resolveText}>Mark resolved</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const row = StyleSheet.create({
  wrap:        { flexDirection: 'row', gap: Spacing.sm, paddingVertical: Spacing.sm, borderBottomWidth: 0.5, borderColor: Colors.border },
  icon:        { width: 36, height: 36, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  iconText:    { fontSize: 16 },
  body:        { flex: 1 },
  top:         { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  title:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.slate, flex: 1, lineHeight: 18 },
  time:        { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateL, flexShrink: 0, marginTop: 2 },
  sub:         { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateM, marginTop: 2 },
  resolveBtn:  { marginTop: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: Colors.warmPale },
  resolveText: { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.warmDeep },
})

// ── Main screen ───────────────────────────────────────────────────────────────

export default function FamilyFeedScreen() {
  const { session } = useAuthStore()
  const { events, isLoading, loadFeed, subscribeRealtime, unsubscribeRealtime, resolveEvent } = useEventsStore()

  useEffect(() => {
    if (!session) return
    loadFeed(session.group_id)
    subscribeRealtime(session.group_id)
    return () => unsubscribeRealtime()
  }, [session?.group_id])

  const handleResolve = useCallback(async (eventId: string) => {
    if (!session) return
    await resolveEvent(eventId, session.user_id)
  }, [session])

  const grouped = groupEventsByDate(events)

  // Flatten for FlatList with section headers
  const listData: (string | Event)[] = []
  for (const group of grouped) {
    listData.push(group.title)
    listData.push(...group.data)
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={listData}
        keyExtractor={(item) => typeof item === 'string' ? item : item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <Text style={styles.screenTitle}>Dashboard</Text>
            <ParentStatusCard />
            <Text style={styles.sectionLabel}>Activity</Text>
          </>
        }
        renderItem={({ item }) => {
          if (typeof item === 'string') {
            return <Text style={styles.dateHeader}>{item}</Text>
          }
          return <EventRow event={item} onResolve={handleResolve} />
        }}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => session && loadFeed(session.group_id)}
            tintColor={Colors.sage}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🌿</Text>
            <Text style={styles.emptyText}>No activity yet. Once Harold taps a button, it'll appear here.</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.paper },
  list:         { padding: Spacing.lg, paddingBottom: 100 },
  screenTitle:  { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.md },
  sectionLabel: { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  dateHeader:   { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: Spacing.md, marginBottom: 4 },
  empty:        { alignItems: 'center', paddingTop: Spacing.xl },
  emptyIcon:    { fontSize: 36, marginBottom: Spacing.md },
  emptyText:    { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateL, textAlign: 'center', lineHeight: 22 },
})
