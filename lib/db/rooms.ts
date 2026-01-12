import { supabase } from '@/lib/supabaseClient'

export interface CreateRoomData {
  pack: string
  sessionLength: number
  hostNickname: string
}

export interface Room {
  id: string
  code: string
  pack: string
  status: 'lobby' | 'playing' | 'finished'
  current_round_id: string | null
  created_at: string
}

export interface Player {
  id: string
  room_id: string
  nickname: string
  avatar: string | null
  is_host: boolean
  points: number
  joined_at: string
}

/**
 * Generate a random 6-character room code (uppercase letters + digits)
 * Excludes confusing characters: 0, O, I, 1
 */
function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

/**
 * Create a new room with a unique code
 */
export async function createRoom(data: CreateRoomData): Promise<{
  room: Room | null
  player: Player | null
  error: Error | null
}> {
  try {
    // Generate unique room code
    let code = generateRoomCode()
    let attempts = 0
    const maxAttempts = 10

    // Check if code exists, regenerate if needed
    while (attempts < maxAttempts) {
      const { data: existingRoom } = await supabase
        .from('rooms')
        .select('code')
        .eq('code', code)
        .single()

      if (!existingRoom) {
        break // Code is unique
      }

      code = generateRoomCode()
      attempts++
    }

    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique room code')
    }

    // Create room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({
        code,
        pack: data.pack,
        status: 'lobby',
      })
      .select()
      .single()

    if (roomError) throw roomError
    if (!room) throw new Error('Failed to create room')

    // Create host player
    const { data: player, error: playerError } = await supabase
      .from('players')
      .insert({
        room_id: room.id,
        nickname: data.hostNickname,
        is_host: true,
        points: 0,
      })
      .select()
      .single()

    if (playerError) {
      // Rollback: delete room if player creation fails
      await supabase.from('rooms').delete().eq('id', room.id)
      throw playerError
    }

    return { room, player, error: null }
  } catch (error) {
    return {
      room: null,
      player: null,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Get room by code
 */
export async function getRoomByCode(code: string): Promise<{
  room: Room | null
  error: Error | null
}> {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code.toUpperCase())
      .single()

    if (error) throw error
    return { room: data, error: null }
  } catch (error) {
    return {
      room: null,
      error: error instanceof Error ? error : new Error('Room not found'),
    }
  }
}

/**
 * Generate a unique nickname by appending a suffix if needed
 */
async function generateUniqueNickname(
  roomId: string,
  baseNickname: string
): Promise<string> {
  // Check if base nickname is available
  const { data: existing } = await supabase
    .from('players')
    .select('id')
    .eq('room_id', roomId)
    .eq('nickname', baseNickname)
    .single()

  if (!existing) {
    return baseNickname
  }

  // Try with suffixes
  for (let i = 1; i <= 999; i++) {
    const candidate = `${baseNickname}${i}`
    const { data: exists } = await supabase
      .from('players')
      .select('id')
      .eq('room_id', roomId)
      .eq('nickname', candidate)
      .single()

    if (!exists) {
      return candidate
    }
  }

  // Fallback: use timestamp
  return `${baseNickname}${Date.now().toString().slice(-4)}`
}

/**
 * Join a room as a player
 * Automatically handles duplicate nicknames by appending a suffix
 */
export async function joinRoom(
  code: string,
  nickname: string
): Promise<{
  player: Player | null
  finalNickname: string | null
  error: Error | null
}> {
  try {
    // Validate inputs
    if (!code || !nickname) {
      return {
        player: null,
        finalNickname: null,
        error: new Error('Room code and nickname are required'),
      }
    }

    // Get room by code
    const { room, error: roomError } = await getRoomByCode(code)
    if (roomError || !room) {
      return {
        player: null,
        finalNickname: null,
        error: new Error('Room not found. Please check the room code.'),
      }
    }

    // Check if room is still in lobby status
    if (room.status !== 'lobby') {
      return {
        player: null,
        finalNickname: null,
        error: new Error('Room is no longer accepting players'),
      }
    }

    // Generate unique nickname (auto-append suffix if needed)
    const finalNickname = await generateUniqueNickname(room.id, nickname.trim())

    // Create player
    const { data: player, error: playerError } = await supabase
      .from('players')
      .insert({
        room_id: room.id,
        nickname: finalNickname,
        is_host: false,
        points: 0,
      })
      .select()
      .single()

    if (playerError) throw playerError
    if (!player) throw new Error('Failed to create player')

    return { player, finalNickname, error: null }
  } catch (error) {
    return {
      player: null,
      finalNickname: null,
      error:
        error instanceof Error
          ? error
          : new Error('Failed to join room. Please try again.'),
    }
  }
}

/**
 * Get all players in a room
 */
export async function getPlayersByRoomId(roomId: string): Promise<{
  players: Player[]
  error: Error | null
}> {
  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true })

    if (error) throw error
    return { players: data || [], error: null }
  } catch (error) {
    return {
      players: [],
      error: error instanceof Error ? error : new Error('Failed to fetch players'),
    }
  }
}

/**
 * Get player by ID
 */
export async function getPlayerById(playerId: string): Promise<{
  player: Player | null
  error: Error | null
}> {
  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('id', playerId)
      .single()

    if (error) throw error
    return { player: data, error: null }
  } catch (error) {
    return {
      player: null,
      error: error instanceof Error ? error : new Error('Player not found'),
    }
  }
}

