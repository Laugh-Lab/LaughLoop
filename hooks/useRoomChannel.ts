import { useEffect, useState, useRef } from 'react'
import { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabaseClient'
import type { Player } from '@/lib/db/rooms'

interface UseRoomChannelOptions {
  roomId: string
  playerId: string
  onPlayersUpdate?: (players: Player[]) => void
  onPlayerJoined?: (player: Player) => void
  onPlayerLeft?: (playerId: string) => void
}

interface PresencePayload {
  playerId: string
  nickname: string
  onlineAt: string
}

// Presence state is keyed by presence key, values are arrays of payloads
type PresenceState = Record<string, PresencePayload[]>

export function useRoomChannel({
  roomId,
  playerId,
  onPlayersUpdate,
  onPlayerJoined,
  onPlayerLeft,
}: UseRoomChannelOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [onlinePlayers, setOnlinePlayers] = useState<Set<string>>(new Set())
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!roomId || !playerId) return

    // Create a channel for this room
    const channel = supabase.channel(`room:${roomId}`, {
      config: {
        presence: {
          key: playerId,
        },
      },
    })

    // Subscribe to presence changes
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresencePayload>()
        const onlineIds = new Set<string>()

        Object.values(state).forEach((presences) => {
          if (Array.isArray(presences)) {
            presences.forEach((presence: PresencePayload) => {
              if (presence?.playerId) {
                onlineIds.add(presence.playerId)
              }
            })
          }
        })

        setOnlinePlayers(onlineIds)
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        newPresences.forEach((presence: any) => {
          const payload = presence as PresencePayload
          if (payload?.playerId && payload.playerId !== playerId) {
            setOnlinePlayers((prev) => new Set([...prev, payload.playerId]))
          }
        })
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        leftPresences.forEach((presence: any) => {
          const payload = presence as PresencePayload
          if (payload?.playerId) {
            setOnlinePlayers((prev) => {
              const next = new Set(prev)
              next.delete(payload.playerId)
              return next
            })
          }
        })
      })

    // Subscribe to database changes
    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          // Fetch updated players list
          const { data: players } = await supabase
            .from('players')
            .select('*')
            .eq('room_id', roomId)
            .order('joined_at', { ascending: true })

          if (players) {
            onPlayersUpdate?.(players as Player[])
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          onPlayerJoined?.(payload.new as Player)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          onPlayerLeft?.(payload.old.id)
        }
      )

    // Track presence
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true)

        // Get current player info for presence
        const { data: player } = await supabase
          .from('players')
          .select('id, nickname')
          .eq('id', playerId)
          .single()

        if (player) {
          const presencePayload = {
            playerId: player.id,
            nickname: player.nickname,
            onlineAt: new Date().toISOString(),
          }
          await channel.track(presencePayload)
        }
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
        setIsConnected(false)
      }
    })

    channelRef.current = channel

    // Cleanup
    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe()
        channelRef.current = null
      }
      setIsConnected(false)
    }
  }, [roomId, playerId, onPlayersUpdate, onPlayerJoined, onPlayerLeft])

  return {
    isConnected,
    onlinePlayers,
  }
}

