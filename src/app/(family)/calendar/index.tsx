// src/app/(family)/calendar/index.tsx
// Shared family calendar. Shows a week strip at the top,
// today's events below, and an add event button.

import { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Modal, TextInput,
  KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  format, startOfWeek, addDays, isToday,
  isSameDay, parseISO, addWeeks, subWeeks,
} from 'date-fns'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'
import type { CalendarEvent, Profile } from '@/types'

const CATEGORY_META = {
  appointment: { icon: '🏥', color: Colors.sage },
  visit:       { icon: '🤝', color: Colors.blue },
  medication:  { icon: '💊', color: Colors.warm },
  task:        { icon: '✅', color: Colors.slateM },
  other:       { icon: '📌', color: Colors.slateM },
}

// ── Week strip ───────────────────────────────────────────────────

function WeekStrip({
  selectedDate,
  onSelectDate,
  weekStart,
  onPrevWeek,
  onNextWeek,
  eventDates,
}: {
  selectedDate: Date
  onSelectDate: (d: Date) => void
  weekStart: Date
  onPrevWeek: () => void
  onNextWeek: () => void
  eventDates: string[]
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return (
    <View style={week.wrap}>
      <View style={week.header}>
        <TouchableOpacity onPress={onPrevWeek} style={week.arrow}>
          <Text style={week.arrowText}>‹</Text>
        </TouchableOpacity>
        <Text style={week.monthLabel}>
          {format(weekStart, 'MMMM yyyy')}
        </Text>
        <TouchableOpacity onPress={onNextWeek} style={week.arrow}>
          <Text style={week.arrowText}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={week.days}>
        {days.map((day) => {
          const selected = isSameDay(day, selectedDate)
          const today = isToday(day)
          const hasEvent = eventDates.includes(format(day, 'yyyy-MM-dd'))
          return (
            <TouchableOpacity
              key={day.toISOString()}
              style={[week.day, selected && week.daySelected, today && !selected && week.dayToday]}
              onPress={() => onSelectDate(day)}
            >
              <Text style={[week.dayName, selected && week.dayTextSelected]}>
                {format(day, 'EEE')[0]}
              </Text>
              <Text style={[week.dayNum, selected && week.dayTextSelected, today && !selected && week.dayNumToday]}>
                {format(day, 'd')}
              </Text>
              {hasEvent && (
                <View style={[week.dot, selected && week.dotSelected]} />
              )}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const week = StyleSheet.create({
  wrap:           { backgroundColor: Colors.white, borderBottomWidth: 0.5, borderColor: Colors.border, paddingBottom: Spacing.sm },
  header:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  monthLabel:     { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.slate },
  arrow:          { padding: Spacing.sm },
  arrowText:      { fontSize: 22, color: Colors.slateM },
  days:           { flexDirection: 'row', paddingHorizontal: Spacing.md },
  day:            { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radius.sm, gap: 3 },
  daySelected:    { backgroundColor: Colors.sage },
  dayToday:       { backgroundColor: Colors.sageUltra },
  dayName:        { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase' },
  dayNum:         { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.slateM },
  dayNumToday:    { color: Colors.sage },
  dayTextSelected:{ color: Colors.white },
  dot:            { width: 4, height: 4, borderRadius: Radius.full, backgroundColor: Colors.warm },
  dotSelected:    { backgroundColor: Colors.white },
})

// ── Event card ───────────────────────────────────────────────────

function EventCard({ event, onComplete }: { event: CalendarEvent; onComplete: (id: string) => void }) {
  const meta = CATEGORY_META[event.event_category] ?? CATEGORY_META.other
  const assignedName = (event as any).assigned_profile?.full_name?.split(' ')[0]

  return (
    <View style={[evCard.wrap, event.completed && evCard.completed]}>
      <View style={evCard.timeCol}>
        <Text style={evCard.timeH}>{format(parseISO(event.event_at), 'h:mm')}</Text>
        <Text style={evCard.timeAMPM}>{format(parseISO(event.event_at), 'a')}</Text>
      </View>
      <View style={[evCard.bar, { backgroundColor: meta.color + '40' }]} />
      <View style={evCard.body}>
        <Text style={[evCard.title, event.completed && evCard.titleDone]}>{event.title}</Text>
        {event.notes && <Text style={evCard.notes} numberOfLines={1}>{event.notes}</Text>}
        {assignedName && (
          <View style={evCard.assignedRow}>
            <View style={evCard.assignedAvatar}>
              <Text style={evCard.assignedInitial}>{assignedName[0]}</Text>
            </View>
            <Text style={evCard.assignedName}>{assignedName}</Text>
          </View>
        )}
      </View>
      <View style={evCard.right}>
        <Text style={evCard.icon}>{meta.icon}</Text>
        {!event.completed && (
          <TouchableOpacity onPress={() => onComplete(event.id)} style={evCard.checkBtn}>
            <Text style={evCard.checkText}>✓</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const evCard = StyleSheet.create({
  wrap:           { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm, borderWidth: 0.5, borderColor: Colors.border, alignItems: 'center' },
  completed:      { opacity: 0.5 },
  timeCol:        { width: 38, alignItems: 'center', flexShrink: 0 },
  timeH:          { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.sage },
  timeAMPM:       { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.sageLight },
  bar:            { width: 3, borderRadius: 2, alignSelf: 'stretch', flexShrink: 0 },
  body:           { flex: 1 },
  title:          { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.slate },
  titleDone:      { textDecorationLine: 'line-through', color: Colors.slateL },
  notes:          { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateM, marginTop: 2 },
  assignedRow:    { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  assignedAvatar: { width: 18, height: 18, borderRadius: Radius.full, backgroundColor: Colors.bluePale, alignItems: 'center', justifyContent: 'center' },
  assignedInitial:{ fontFamily: FontFamily.bodyMed, fontSize: 9, color: Colors.blue },
  assignedName:   { fontFamily: FontFamily.body, fontSize: FontSize.xs, color: Colors.slateM },
  right:          { alignItems: 'center', gap: 6, flexShrink: 0 },
  icon:           { fontSize: 18 },
  checkBtn:       { width: 26, height: 26, borderRadius: Radius.full, backgroundColor: Colors.sagePale, alignItems: 'center', justifyContent: 'center' },
  checkText:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.sage },
})

// ── Add event modal ───────────────────────────────────────────────

function AddEventModal({
  visible,
  selectedDate,
  groupId,
  userId,
  onClose,
  onAdded,
}: {
  visible: boolean
  selectedDate: Date
  groupId: string
  userId: string
  onClose: () => void
  onAdded: () => void
}) {
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('10:00')
  const [notes, setNotes] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleAdd = async () => {
    if (!title.trim()) return
    setIsLoading(true)
    try {
      const [h, m] = time.split(':').map(Number)
      const eventAt = new Date(selectedDate)
      eventAt.setHours(h, m, 0, 0)

      const { error } = await supabase.from('calendar_events').insert({
        group_id:   groupId,
        title:      title.trim(),
        notes:      notes.trim() || null,
        event_at:   eventAt.toISOString(),
        created_by: userId,
        assigned_to: userId,
      })
      if (error) throw error
      setTitle('')
      setNotes('')
      setTime('10:00')
      onAdded()
      onClose()
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={modal.overlay}>
          <View style={modal.sheet}>
            <View style={modal.handle} />
            <Text style={modal.title}>Add event</Text>
            <Text style={modal.dateLabel}>
              {format(selectedDate, 'EEEE, MMMM d')}
            </Text>

            <Text style={modal.label}>Title</Text>
            <TextInput
              style={modal.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Dr. Chen — Cardiology"
              placeholderTextColor={Colors.slateL}
              autoFocus
            />

            <Text style={modal.label}>Time</Text>
            <TextInput
              style={modal.input}
              value={time}
              onChangeText={setTime}
              placeholder="HH:MM"
              placeholderTextColor={Colors.slateL}
              keyboardType="numbers-and-punctuation"
            />

            <Text style={modal.label}>Notes (optional)</Text>
            <TextInput
              style={[modal.input, modal.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Location, who's driving, etc."
              placeholderTextColor={Colors.slateL}
              multiline
            />

            <TouchableOpacity
              style={[modal.btn, (!title.trim() || isLoading) && modal.btnDisabled]}
              onPress={handleAdd}
              disabled={!title.trim() || isLoading}
            >
              {isLoading
                ? <ActivityIndicator color={Colors.white} />
                : <Text style={modal.btnText}>Add to calendar</Text>
              }
            </TouchableOpacity>

            <TouchableOpacity style={modal.cancelBtn} onPress={onClose}>
              <Text style={modal.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const modal = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(27,42,59,0.5)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: Colors.white, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.lg, paddingBottom: 40 },
  handle:     { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: Spacing.md },
  title:      { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.slate, marginBottom: 4 },
  dateLabel:  { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM, marginBottom: Spacing.lg },
  label:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.slateM, marginBottom: 6 },
  input:      { backgroundColor: Colors.paper, borderRadius: Radius.sm, borderWidth: 0.5, borderColor: Colors.border, padding: Spacing.md, fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slate, marginBottom: Spacing.md },
  notesInput: { height: 72, textAlignVertical: 'top' },
  btn:        { backgroundColor: Colors.sage, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginBottom: Spacing.sm },
  btnDisabled:{ opacity: 0.5 },
  btnText:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
  cancelBtn:  { padding: Spacing.sm, alignItems: 'center' },
  cancelText: { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM },
})

// ── Main screen ───────────────────────────────────────────────────

export default function CalendarScreen() {
  const { session } = useAuthStore()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const loadEvents = async () => {
    if (!session) return
    setIsLoading(true)
    try {
      const start = startOfWeek(weekStart, { weekStartsOn: 1 })
      const end = addDays(start, 6)

      const { data, error } = await supabase
        .from('calendar_events')
        .select(`*, assigned_profile:profiles!calendar_events_assigned_to_fkey(id, full_name)`)
        .eq('group_id', session.group_id)
        .gte('event_at', start.toISOString())
        .lte('event_at', end.toISOString())
        .order('event_at', { ascending: true })

      if (error) throw error
      setEvents(data ?? [])
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadEvents() }, [session?.group_id, weekStart])

  const handleComplete = async (eventId: string) => {
    await supabase
      .from('calendar_events')
      .update({ completed: true, completed_at: new Date().toISOString() })
      .eq('id', eventId)
    loadEvents()
  }

  const dayEvents = events.filter(e => isSameDay(parseISO(e.event_at), selectedDate))
  const eventDates = events.map(e => format(parseISO(e.event_at), 'yyyy-MM-dd'))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Calendar</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <WeekStrip
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        weekStart={weekStart}
        onPrevWeek={() => setWeekStart(w => subWeeks(w, 1))}
        onNextWeek={() => setWeekStart(w => addWeeks(w, 1))}
        eventDates={eventDates}
      />

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={styles.dayTitle}>
          {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE, MMMM d')}
        </Text>

        {isLoading && (
          <ActivityIndicator color={Colors.sage} style={{ marginTop: Spacing.lg }} />
        )}

        {!isLoading && dayEvents.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No events this day</Text>
            <TouchableOpacity onPress={() => setShowAddModal(true)}>
              <Text style={styles.emptyAdd}>+ Add an event</Text>
            </TouchableOpacity>
          </View>
        )}

        {dayEvents.map(event => (
          <EventCard key={event.id} event={event} onComplete={handleComplete} />
        ))}
      </ScrollView>

      {session && (
        <AddEventModal
          visible={showAddModal}
          selectedDate={selectedDate}
          groupId={session.group_id}
          userId={session.user_id}
          onClose={() => setShowAddModal(false)}
          onAdded={loadEvents}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: Colors.paper },
  topBar:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.sm, backgroundColor: Colors.white, borderBottomWidth: 0.5, borderColor: Colors.border },
  screenTitle: { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate },
  addBtn:      { backgroundColor: Colors.sage, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 6 },
  addBtnText:  { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.white },
  list:        { padding: Spacing.lg, paddingBottom: 100 },
  dayTitle:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.slateM, marginBottom: Spacing.md, textTransform: 'uppercase', letterSpacing: 0.7, fontSize: FontSize.xs },
  empty:       { alignItems: 'center', paddingTop: Spacing.xl },
  emptyIcon:   { fontSize: 36, marginBottom: Spacing.sm },
  emptyText:   { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateL, marginBottom: Spacing.sm },
  emptyAdd:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.sage },
})
