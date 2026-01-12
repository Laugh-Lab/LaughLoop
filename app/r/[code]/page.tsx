'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import {
  getRoomByCode,
  getPlayersByRoomId,
  getPlayerById,
  type Player,
  type Room,
} from '@/lib/db/rooms'
import { getPlayerSession } from '@/lib/storage'
import { useRoomChannel } from '@/hooks/useRoomChannel'

interface LobbyPageProps {
  params: {
    code: string
  }
}

export default function LobbyPage({ params }: LobbyPageProps) {
  const router = useRouter()
  const { code } = params
  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadRoomData = async () => {
      setIsLoading(true)
      setError(null)

      // Get current player from localStorage
      const session = getPlayerSession()
      if (!session.playerId || !session.roomCode) {
        setError('Not joined to this room. Please join first.')
        setIsLoading(false)
        return
      }

      if (session.roomCode.toUpperCase() !== code.toUpperCase()) {
        setError('Room code mismatch. Please join the correct room.')
        setIsLoading(false)
        return
      }

      // Fetch room
      const { room: roomData, error: roomError } = await getRoomByCode(code)
      if (roomError || !roomData) {
        // Clear invalid session if room doesn't exist
        if (roomError?.message.includes('not found')) {
          // Room code is invalid - clear session
          const { clearPlayerSession } = await import('@/lib/storage')
          clearPlayerSession()
        }
        setError(
          roomError?.message ||
            'Room not found. Please check the room code and try again.'
        )
        setIsLoading(false)
        return
      }

      setRoom(roomData)

      // Fetch current player - recover from localStorage
      const { player: playerData, error: playerError } = await getPlayerById(
        session.playerId
      )
      if (playerError || !playerData) {
        // Player not found - clear session and ask to rejoin
        const { clearPlayerSession } = await import('@/lib/storage')
        clearPlayerSession()
        setError(
          'Your session expired. Please join the room again with your nickname.'
        )
        setIsLoading(false)
        return
      }

      if (playerData.room_id !== roomData.id) {
        // Player is in a different room - clear session
        const { clearPlayerSession } = await import('@/lib/storage')
        clearPlayerSession()
        setError('You are not in this room. Please join again.')
        setIsLoading(false)
        return
      }

      setCurrentPlayer(playerData)

      // Fetch all players
      const { players: playersData } = await getPlayersByRoomId(roomData.id)
      setPlayers(playersData || [])

      setIsLoading(false)
    }

    loadRoomData()
  }, [code])

  // Set up realtime channel when room and player are loaded
  const { isConnected, onlinePlayers } = useRoomChannel({
    roomId: room?.id || '',
    playerId: currentPlayer?.id || '',
    onPlayersUpdate: (updatedPlayers) => {
      setPlayers(updatedPlayers)
    },
    onPlayerJoined: (newPlayer) => {
      setPlayers((prev) => {
        // Avoid duplicates
        if (prev.some((p) => p.id === newPlayer.id)) {
          return prev
        }
        return [...prev, newPlayer].sort(
          (a, b) =>
            new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime()
        )
      })
    },
    onPlayerLeft: (playerId) => {
      setPlayers((prev) => prev.filter((p) => p.id !== playerId))
    },
  })

  const isHost = currentPlayer?.is_host || false

  if (isLoading) {
    return (
      <>
        <Header />
        <Container>
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-gray-600 dark:text-gray-400">Loading room...</p>
          </div>
        </Container>
      </>
    )
  }

  if (error || !room) {
    return (
      <>
        <Header />
        <Container>
          <div className="max-w-2xl mx-auto">
            <Card>
              <div className="text-center space-y-4">
                <p className="text-red-600 dark:text-red-400">
                  {error || 'Room not found'}
                </p>
                <Button href="/join" variant="primary">
                  Join Room
                </Button>
                <Button href="/" variant="secondary">
                  Back to Home
                </Button>
              </div>
            </Card>
          </div>
        </Container>
      </>
    )
  }

  return (
    <>
      <Header />
      <Container>
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 text-gray-900 dark:text-white">
              Room Lobby
            </h1>
            <div className="flex items-center justify-center gap-3">
              <p className="text-2xl font-mono text-purple-600 dark:text-purple-400">
                {code.toUpperCase()}
              </p>
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected
                      ? 'bg-green-500 animate-pulse'
                      : 'bg-gray-400'
                  }`}
                  title={isConnected ? 'Connected' : 'Connecting...'}
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {isConnected ? 'Live' : 'Connecting...'}
                </span>
              </div>
            </div>
          </div>

          <Card className="mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Players ({players.length})
            </h2>
            {players.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400 text-center py-4">
                No players yet...
              </p>
            ) : (
              <div className="space-y-2">
                {players.map((player) => {
                  const isOnline = onlinePlayers.has(player.id)
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        player.id === currentPlayer?.id
                          ? 'bg-purple-50 dark:bg-purple-900/20 border-2 border-purple-200 dark:border-purple-800'
                          : 'bg-gray-50 dark:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            isOnline
                              ? 'bg-green-500'
                              : 'bg-gray-300 dark:bg-gray-600'
                          }`}
                          title={isOnline ? 'Online' : 'Offline'}
                        />
                        <span className="text-gray-900 dark:text-white">
                          {player.nickname}
                          {player.id === currentPlayer?.id && (
                            <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                              (You)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {player.points > 0 && (
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {player.points} pts
                          </span>
                        )}
                        {player.is_host && (
                          <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded">
                            Host
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {isHost && (
            <div className="space-y-4">
              <Button
                href={`/r/${code}/play`}
                variant="primary"
                className="w-full"
              >
                Start Game
              </Button>
            </div>
          )}

          {!isHost && (
            <div className="text-center text-gray-600 dark:text-gray-400">
              <p>Waiting for host to start the game...</p>
            </div>
          )}
        </div>
      </Container>
    </>
  )
}

