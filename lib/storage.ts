const STORAGE_KEYS = {
  PLAYER_ID: 'laughloop_player_id',
  ROOM_CODE: 'laughloop_room_code',
} as const

/**
 * Store player ID and room code in localStorage
 */
export function storePlayerSession(playerId: string, roomCode: string) {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(STORAGE_KEYS.PLAYER_ID, playerId)
    localStorage.setItem(STORAGE_KEYS.ROOM_CODE, roomCode.toUpperCase())
  } catch (error) {
    console.error('Failed to store player session:', error)
  }
}

/**
 * Get player ID from localStorage
 */
export function getPlayerId(): string | null {
  if (typeof window === 'undefined') return null

  try {
    return localStorage.getItem(STORAGE_KEYS.PLAYER_ID)
  } catch (error) {
    console.error('Failed to get player ID:', error)
    return null
  }
}

/**
 * Get room code from localStorage
 */
export function getRoomCode(): string | null {
  if (typeof window === 'undefined') return null

  try {
    return localStorage.getItem(STORAGE_KEYS.ROOM_CODE)
  } catch (error) {
    console.error('Failed to get room code:', error)
    return null
  }
}

/**
 * Clear player session from localStorage
 */
export function clearPlayerSession() {
  if (typeof window === 'undefined') return

  try {
    localStorage.removeItem(STORAGE_KEYS.PLAYER_ID)
    localStorage.removeItem(STORAGE_KEYS.ROOM_CODE)
  } catch (error) {
    console.error('Failed to clear player session:', error)
  }
}

/**
 * Get full player session data
 */
export function getPlayerSession(): {
  playerId: string | null
  roomCode: string | null
} {
  return {
    playerId: getPlayerId(),
    roomCode: getRoomCode(),
  }
}

