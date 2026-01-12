import { useEffect, useState } from 'react'
import { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabaseClient'
import {
  getCurrentRound,
  getRoundSubmissions,
  getRoundVotes,
  type Round,
  type Submission,
  type Vote,
} from '@/lib/db/game'
import type { Room } from '@/lib/db/rooms'

interface UseGameStateOptions {
  roomId: string
  onStateChange?: (state: GameState) => void
}

export interface GameState {
  room: Room | null
  round: Round | null
  submissions: Submission[]
  votes: Vote[]
  isLoading: boolean
  error: string | null
}

export function useGameState({
  roomId,
  onStateChange,
}: UseGameStateOptions): GameState {
  const [room, setRoom] = useState<Room | null>(null)
  const [round, setRound] = useState<Round | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [votes, setVotes] = useState<Vote[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!roomId) return

    let channel: RealtimeChannel | null = null

    const loadGameState = async () => {
      setIsLoading(true)
      setError(null)

      try {
        // Load room
        const { data: roomData, error: roomError } = await supabase
          .from('rooms')
          .select('*')
          .eq('id', roomId)
          .single()

        if (roomError) throw roomError
        setRoom(roomData as Room)

        // Load current round if exists
        if (roomData?.current_round_id) {
          const { round: roundData } = await getCurrentRound(roomId)
          setRound(roundData)

          if (roundData) {
            // Load submissions and votes
            const { submissions: subs } = await getRoundSubmissions(roundData.id)
            setSubmissions(subs)

            if (roundData.status === 'voting' || roundData.status === 'revealed') {
              const { votes: votesData } = await getRoundVotes(roundData.id)
              setVotes(votesData)
            }
          }
        } else {
          setRound(null)
          setSubmissions([])
          setVotes([])
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load game state')
      } finally {
        setIsLoading(false)
      }
    }

    loadGameState()

    // Set up Realtime channel for game state
    channel = supabase.channel(`game:${roomId}`)

    // Listen to room changes
    channel
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        async (payload) => {
          const updatedRoom = payload.new as Room
          setRoom(updatedRoom)

          // If current_round_id changed, reload round
          if (updatedRoom.current_round_id) {
            const { round: roundData } = await getCurrentRound(roomId)
            setRound(roundData)

            if (roundData) {
              const { submissions: subs } = await getRoundSubmissions(roundData.id)
              setSubmissions(subs)
            }
          } else {
            setRound(null)
            setSubmissions([])
            setVotes([])
          }
        }
      )
      // Listen to round changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rounds',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          const { round: roundData } = await getCurrentRound(roomId)
          setRound(roundData)

          if (roundData) {
            const { submissions: subs } = await getRoundSubmissions(roundData.id)
            setSubmissions(subs)

            if (roundData.status === 'voting' || roundData.status === 'revealed') {
              const { votes: votesData } = await getRoundVotes(roundData.id)
              setVotes(votesData)
            }
          }
        }
      )
      // Listen to submission changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'submissions',
          filter: `round_id=eq.${room?.current_round_id || ''}`,
        },
        async () => {
          if (round) {
            const { submissions: subs } = await getRoundSubmissions(round.id)
            setSubmissions(subs)
          }
        }
      )
      // Listen to vote changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `round_id=eq.${room?.current_round_id || ''}`,
        },
        async () => {
          if (round) {
            const { votes: votesData } = await getRoundVotes(round.id)
            setVotes(votesData)
          }
        }
      )

    channel.subscribe()

    // Notify state change
    if (onStateChange) {
      const currentState: GameState = {
        room,
        round,
        submissions,
        votes,
        isLoading,
        error,
      }
      onStateChange(currentState)
    }

    return () => {
      if (channel) {
        channel.unsubscribe()
      }
    }
  }, [roomId, round?.id, onStateChange])

  return {
    room,
    round,
    submissions,
    votes,
    isLoading,
    error,
  }
}

