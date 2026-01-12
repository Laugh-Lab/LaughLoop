import { supabase } from '@/lib/supabaseClient'

export type RoundType = 'caption' | 'wyr' | 'most_likely'
export type GameStatus = 'lobby' | 'playing' | 'finished'
export type RoundStatus = 'active' | 'voting' | 'revealed'

export interface Round {
  id: string
  room_id: string
  round_type: RoundType
  prompt: any // JSONB - structure varies by type
  status: RoundStatus
  time_limit: number
  started_at: string | null
  ended_at: string | null
  created_at: string
  round_number: number
}

export interface Submission {
  id: string
  round_id: string
  player_id: string
  payload: any // JSONB - varies by round type
  created_at: string
}

export interface Vote {
  id: string
  round_id: string
  voter_player_id: string
  payload: any // JSONB - varies by round type
  created_at: string
}

// Prompt structures for each round type
export interface CaptionPrompt {
  type: 'caption'
  text: string
  imageUrl?: string
}

export interface WYRPrompt {
  type: 'wyr'
  optionA: string
  optionB: string
}

export interface MostLikelyPrompt {
  type: 'most_likely'
  text: string
}

// Sample prompts for MVP
const SAMPLE_PROMPTS = {
  caption: [
    { type: 'caption' as const, text: 'What would be the worst thing to hear as you are going under anesthesia?' },
    { type: 'caption' as const, text: 'What is the worst thing to say during a job interview?' },
    { type: 'caption' as const, text: 'What would be the worst superpower to have?' },
  ],
  wyr: [
    { type: 'wyr' as const, optionA: 'Have no taste buds', optionB: 'Have no sense of smell' },
    { type: 'wyr' as const, optionA: 'Always be 10 minutes late', optionB: 'Always be 20 minutes early' },
    { type: 'wyr' as const, optionA: 'Have super strength', optionB: 'Have the ability to fly' },
  ],
  most_likely: [
    { type: 'most_likely' as const, text: 'Most likely to get lost in their own neighborhood' },
    { type: 'most_likely' as const, text: 'Most likely to become a millionaire' },
    { type: 'most_likely' as const, text: 'Most likely to survive a zombie apocalypse' },
  ],
}

/**
 * Get the next round number for a room
 */
async function getNextRoundNumber(roomId: string): Promise<number> {
  const { data, error } = await supabase
    .from('rounds')
    .select('round_number')
    .eq('room_id', roomId)
    .order('round_number', { ascending: false })
    .limit(1)
    .single()

  if (error || !data) {
    return 1
  }

  return data.round_number + 1
}

/**
 * Create a new round
 */
export async function createRound(
  roomId: string,
  roundType: RoundType,
  timeLimit: number = 60
): Promise<{ round: Round | null; error: Error | null }> {
  try {
    const roundNumber = await getNextRoundNumber(roomId)

    // Get a random prompt for this round type
    const prompts = SAMPLE_PROMPTS[roundType]
    const prompt = prompts[Math.floor(Math.random() * prompts.length)]

    const { data, error } = await supabase
      .from('rounds')
      .insert({
        room_id: roomId,
        round_type: roundType,
        prompt,
        status: 'active',
        time_limit: timeLimit,
        started_at: new Date().toISOString(),
        round_number: roundNumber,
      })
      .select()
      .single()

    if (error) throw error
    if (!data) throw new Error('Failed to create round')

    // Update room to set current_round_id and status
    const { error: roomError } = await supabase
      .from('rooms')
      .update({
        current_round_id: data.id,
        status: 'playing',
      })
      .eq('id', roomId)

    if (roomError) throw roomError

    return { round: data as Round, error: null }
  } catch (error) {
    return {
      round: null,
      error: error instanceof Error ? error : new Error('Failed to create round'),
    }
  }
}

/**
 * Get current round for a room
 */
export async function getCurrentRound(
  roomId: string
): Promise<{ round: Round | null; error: Error | null }> {
  try {
    const { data: room } = await supabase
      .from('rooms')
      .select('current_round_id')
      .eq('id', roomId)
      .single()

    if (!room?.current_round_id) {
      return { round: null, error: null }
    }

    const { data, error } = await supabase
      .from('rounds')
      .select('*')
      .eq('id', room.current_round_id)
      .single()

    if (error) throw error
    return { round: data as Round, error: null }
  } catch (error) {
    return {
      round: null,
      error: error instanceof Error ? error : new Error('Failed to get round'),
    }
  }
}

/**
 * Update round status
 */
export async function updateRoundStatus(
  roundId: string,
  status: RoundStatus
): Promise<{ error: Error | null }> {
  try {
    const updateData: any = { status }

    if (status === 'voting') {
      // Mark submission phase as ended
      const { data: round } = await supabase
        .from('rounds')
        .select('started_at, time_limit')
        .eq('id', roundId)
        .single()

      if (round?.started_at) {
        const submissionEnd = new Date(
          new Date(round.started_at).getTime() + round.time_limit * 1000
        )
        updateData.ended_at = submissionEnd.toISOString()
      }
    }

    const { error } = await supabase
      .from('rounds')
      .update(updateData)
      .eq('id', roundId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    return {
      error: error instanceof Error ? error : new Error('Failed to update round'),
    }
  }
}

/**
 * Submit an answer (caption or WYR choice)
 */
export async function submitAnswer(
  roundId: string,
  playerId: string,
  payload: any
): Promise<{ submission: Submission | null; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from('submissions')
      .insert({
        round_id: roundId,
        player_id: playerId,
        payload,
      })
      .select()
      .single()

    if (error) throw error
    return { submission: data as Submission, error: null }
  } catch (error) {
    return {
      submission: null,
      error:
        error instanceof Error
          ? error
          : new Error('Failed to submit answer'),
    }
  }
}

/**
 * Vote on submissions/choices
 */
export async function submitVote(
  roundId: string,
  voterId: string,
  payload: any
): Promise<{ vote: Vote | null; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from('votes')
      .insert({
        round_id: roundId,
        voter_player_id: voterId,
        payload,
      })
      .select()
      .single()

    if (error) throw error
    return { vote: data as Vote, error: null }
  } catch (error) {
    return {
      vote: null,
      error: error instanceof Error ? error : new Error('Failed to submit vote'),
    }
  }
}

/**
 * Get all submissions for a round
 */
export async function getRoundSubmissions(
  roundId: string
): Promise<{ submissions: Submission[]; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .eq('round_id', roundId)
      .order('created_at', { ascending: true })

    if (error) throw error
    return { submissions: data || [], error: null }
  } catch (error) {
    return {
      submissions: [],
      error: error instanceof Error ? error : new Error('Failed to get submissions'),
    }
  }
}

/**
 * Get all votes for a round
 */
export async function getRoundVotes(
  roundId: string
): Promise<{ votes: Vote[]; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from('votes')
      .select('*')
      .eq('round_id', roundId)

    if (error) throw error
    return { votes: data || [], error: null }
  } catch (error) {
    return {
      votes: [],
      error: error instanceof Error ? error : new Error('Failed to get votes'),
    }
  }
}

/**
 * Calculate round results and update player points
 */
export async function calculateRoundResults(
  roundId: string
): Promise<{ error: Error | null }> {
  try {
    // Get round info
    const { round } = await getCurrentRound(roundId)
    if (!round) {
      return { error: new Error('Round not found') }
    }

    // Get all votes
    const { votes } = await getRoundVotes(roundId)

    // Calculate points based on round type
    if (round.round_type === 'caption' || round.round_type === 'wyr') {
      // Count votes per submission
      const voteCounts: Record<string, number> = {}
      votes.forEach((vote) => {
        const submissionId = vote.payload.submissionId
        if (submissionId) {
          voteCounts[submissionId] = (voteCounts[submissionId] || 0) + 1
        }
      })

      // Award points to winners
      const maxVotes = Math.max(...Object.values(voteCounts), 0)
      const winners = Object.entries(voteCounts)
        .filter(([_, count]) => count === maxVotes)
        .map(([submissionId]) => submissionId)

      // Get submission owners and award points
      if (winners.length > 0) {
        const { data: submissions } = await supabase
          .from('submissions')
          .select('player_id')
          .in('id', winners)

        if (submissions) {
          const playerIds = submissions.map((s) => s.player_id)
          // Award 1 point per vote to winners
          for (const playerId of playerIds) {
            await supabase.rpc('increment_player_points', {
              player_id: playerId,
              points: maxVotes,
            })
          }
        }
      }
    } else if (round.round_type === 'most_likely') {
      // Count votes per target player
      const voteCounts: Record<string, number> = {}
      votes.forEach((vote) => {
        const targetId = vote.payload.targetId
        if (targetId) {
          voteCounts[targetId] = (voteCounts[targetId] || 0) + 1
        }
      })

      // Award points to most voted players
      const maxVotes = Math.max(...Object.values(voteCounts), 0)
      const winners = Object.entries(voteCounts)
        .filter(([_, count]) => count === maxVotes)
        .map(([playerId]) => playerId)

      // Award points
      for (const playerId of winners) {
        await supabase.rpc('increment_player_points', {
          player_id: playerId,
          points: maxVotes,
        })
      }
    }

    return { error: null }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error
          : new Error('Failed to calculate results'),
    }
  }
}

/**
 * Move to next round or finish game
 */
export async function advanceGameState(
  roomId: string,
  action: 'next_round' | 'finish'
): Promise<{ error: Error | null }> {
  try {
    if (action === 'finish') {
      // Mark room as finished
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'finished', current_round_id: null })
        .eq('id', roomId)

      if (error) throw error
    } else {
      // Clear current round (host will create next round)
      const { error } = await supabase
        .from('rooms')
        .update({ current_round_id: null })
        .eq('id', roomId)

      if (error) throw error
    }

    return { error: null }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error
          : new Error('Failed to advance game state'),
    }
  }
}

