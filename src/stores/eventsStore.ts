// stores/eventsStore.ts
// Manages the activity feed with realtime updates and offline queue.

import { create } from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { nanoid } from 'nanoid/non-secure'
import { supabase } from '@/lib/supabase'
import type { Event, QueuedEvent, EventType } from '@/types'

const QUEUE_KEY = 'eldersync:offline_queue'

interface EventsState {
  events: Event[]
  isLoading: boolean
  offlineQueue: QueuedEvent[]
  realtimeChannel: ReturnType<typeof supabase.channel> | null

  // Actions
  loadFeed: (groupId: string) => Promise<void>
  subscribeRealtime: (groupId: string) => void
  unsubscribeRealtime: () => void
  logEvent: (params: {
    groupId: string
    actorId: string
    eventType: EventType
    title: string
    metadata?: Record<string, unknown>
    needsAction?: boolean
  }) => Promise<void>
  flushQueue: (groupId: string, actorId: string) => Promise<void>
  loadQueue: () => Promise<void>
  resolveEvent: (eventId: string, userId: string) => Promise<void>
}

export const useEventsStore = create<EventsState>((set, get) => ({
  events: [],
  isLoading: false,
  offlineQueue: [],
  realtimeChannel: null,

  // ── loadFeed ───────────────────────────────────────────────────
  loadFeed: async (groupId: string) => {
    set({ isLoading: true })
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`
          *,
          actor:profiles!events_actor_id_fkey(
            id, full_name, avatar_url, role
          )
        `)
        .eq('group_id', groupId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      set({ events: data ?? [] })
    } catch (err) {
      console.error('[eventsStore] loadFeed error:', err)
    } finally {
      set({ isLoading: false })
    }
  },

  // ── subscribeRealtime ──────────────────────────────────────────
  // Opens a Supabase Realtime channel on the events table.
  // New events from any family member (including the parent's button
  // taps) appear in the feed in under 1 second without polling.
  subscribeRealtime: (groupId: string) => {
    const existing = get().realtimeChannel
    if (existing) existing.unsubscribe()

    const channel = supabase
      .channel(`group-feed-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'events',
          filter: `group_id=eq.${groupId}`,
        },
        async (payload) => {
          // Fetch the full event with actor profile joined
          const { data } = await supabase
            .from('events')
            .select(`
              *,
              actor:profiles!events_actor_id_fkey(
                id, full_name, avatar_url, role
              )
            `)
            .eq('id', payload.new.id)
            .single()

          if (data) {
            set((state) => ({
              events: [data, ...state.events],
            }))
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          set((state) => ({
            events: state.events.map((e) =>
              e.id === payload.new.id ? { ...e, ...payload.new } : e
            ),
          }))
        }
      )
      .subscribe()

    set({ realtimeChannel: channel })
  },

  // ── unsubscribeRealtime ────────────────────────────────────────
  unsubscribeRealtime: () => {
    const channel = get().realtimeChannel
    if (channel) {
      channel.unsubscribe()
      set({ realtimeChannel: null })
    }
  },

  // ── logEvent ───────────────────────────────────────────────────
  // Primary action: log a new event.
  // If offline → queues to AsyncStorage.
  // If online → inserts directly to Supabase.
  logEvent: async ({ groupId, actorId, eventType, title, metadata = {}, needsAction = false }) => {
    const netState = await NetInfo.fetch()
    const clientId = nanoid()

    const eventPayload: QueuedEvent = {
      client_id: clientId,
      group_id: groupId,
      actor_id: actorId,
      event_type: eventType,
      title,
      metadata,
      needs_action: needsAction,
      queued_at: new Date().toISOString(),
    }

    if (!netState.isConnected) {
      // Save to offline queue
      const queue = [...get().offlineQueue, eventPayload]
      set({ offlineQueue: queue })
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
      console.log('[eventsStore] queued offline event:', clientId)
      return
    }

    // Online: insert directly
    const { error } = await supabase.from('events').insert({
      group_id: groupId,
      actor_id: actorId,
      event_type: eventType,
      title,
      metadata,
      needs_action: needsAction,
      client_id: clientId,
    })

    if (error) {
      console.error('[eventsStore] logEvent error:', error)
      throw error
    }
  },

  // ── flushQueue ─────────────────────────────────────────────────
  // Called when network reconnects. Inserts all queued events.
  // The client_id UNIQUE constraint on the DB prevents duplicates.
  flushQueue: async (groupId: string, actorId: string) => {
    const queue = get().offlineQueue
    if (queue.length === 0) return

    const inserts = queue.map((q) => ({
      group_id: q.group_id || groupId,
      actor_id: q.actor_id || actorId,
      event_type: q.event_type,
      title: q.title,
      metadata: q.metadata,
      needs_action: q.needs_action,
      client_id: q.client_id,
      created_at: q.queued_at,  // Preserve the original tap time
    }))

    const { error } = await supabase.from('events').insert(inserts)

    if (!error) {
      set({ offlineQueue: [] })
      await AsyncStorage.removeItem(QUEUE_KEY)
      console.log(`[eventsStore] flushed ${inserts.length} queued events`)
    } else {
      console.error('[eventsStore] flush error:', error)
    }
  },

  // ── loadQueue ──────────────────────────────────────────────────
  // Restore the offline queue from AsyncStorage on app launch.
  loadQueue: async () => {
    try {
      const stored = await AsyncStorage.getItem(QUEUE_KEY)
      if (stored) {
        set({ offlineQueue: JSON.parse(stored) })
      }
    } catch {}
  },

  // ── resolveEvent ───────────────────────────────────────────────
  resolveEvent: async (eventId: string, userId: string) => {
    const { error } = await supabase
      .from('events')
      .update({ needs_action: false, resolved_at: new Date().toISOString(), resolved_by: userId })
      .eq('id', eventId)

    if (error) throw error
  },
}))
