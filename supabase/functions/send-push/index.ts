// supabase/functions/send-push/index.ts
// Triggered by the events table trigger (migration 006).
// Fetches push tokens for all group members and sends
// Expo push notifications via the Expo Push API.

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface PushPayload {
  event_id:   string
  group_id:   string
  actor_id:   string
  event_type: string
  title:      string
}

interface ExpoPushMessage {
  to:    string
  title: string
  body:  string
  data?: Record<string, unknown>
  sound?: 'default'
  priority?: 'normal' | 'high'
}

// Map event types to human-readable push copy
const PUSH_COPY: Record<string, { title: string; body: (eventTitle: string) => string }> = {
  feeling_unwell: {
    title: 'Harold needs attention',
    body: () => 'Harold is feeling unwell — check in with them.',
  },
  need_groceries: {
    title: 'Grocery request',
    body: () => 'Harold needs groceries. Can someone help?',
  },
  med_taken: {
    title: 'Meds taken',
    body: (t) => t,
  },
  all_is_well: {
    title: 'Harold says all is well',
    body: () => 'Harold checked in — everything is fine today.',
  },
}

serve(async (req: Request) => {
  try {
    const payload: PushPayload = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Fetch push tokens for all group members EXCEPT the actor
    // (no point notifying the person who just tapped the button)
    const { data: members, error } = await supabase
      .from('family_members')
      .select('user_id, profiles(push_token, full_name)')
      .eq('group_id', payload.group_id)
      .neq('user_id', payload.actor_id)

    if (error) throw error

    // For med_taken: only send if this is the first one today
    // (avoid spamming the family on every single med log)
    if (payload.event_type === 'med_taken') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const { count } = await supabase
        .from('events')
        .select('id', { count: 'exact', head: true })
        .eq('group_id', payload.group_id)
        .eq('event_type', 'med_taken')
        .neq('id', payload.event_id)
        .gte('created_at', today.toISOString())

      if ((count ?? 0) > 0) {
        // Not the first med log today — skip push
        return new Response(JSON.stringify({ skipped: true, reason: 'not_first_med_today' }), {
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    const copy = PUSH_COPY[payload.event_type]
    if (!copy) {
      return new Response(JSON.stringify({ skipped: true, reason: 'no_copy_for_type' }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Build Expo push messages
    const messages: ExpoPushMessage[] = (members ?? [])
      .map((m: any) => m.profiles?.push_token)
      .filter((token: string | null) => token && token.startsWith('ExponentPushToken'))
      .map((token: string) => ({
        to:       token,
        title:    copy.title,
        body:     copy.body(payload.title),
        sound:    'default',
        priority: payload.event_type === 'feeling_unwell' ? 'high' : 'normal',
        data: {
          event_id:   payload.event_id,
          group_id:   payload.group_id,
          event_type: payload.event_type,
        },
      }))

    if (messages.length === 0) {
      return new Response(JSON.stringify({ sent: 0, reason: 'no_tokens' }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Send to Expo Push API in batches of 100
    const BATCH_SIZE = 100
    let totalSent = 0

    for (let i = 0; i < messages.length; i += BATCH_SIZE) {
      const batch = messages.slice(i, i + BATCH_SIZE)
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batch),
      })

      if (!res.ok) {
        console.error('Expo push failed:', await res.text())
      } else {
        totalSent += batch.length
      }
    }

    return new Response(JSON.stringify({ sent: totalSent }), {
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (err) {
    console.error('send-push error:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})