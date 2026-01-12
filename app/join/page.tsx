'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { joinRoom } from '@/lib/db/rooms'
import { storePlayerSession } from '@/lib/storage'

export default function JoinPage() {
  const router = useRouter()
  const [roomCode, setRoomCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    if (!roomCode.trim() || !nickname.trim()) {
      setError('Please enter both room code and nickname')
      setIsLoading(false)
      return
    }

    const { player, finalNickname, error: joinError } = await joinRoom(
      roomCode.trim().toUpperCase(),
      nickname.trim()
    )

    if (joinError || !player) {
      setError(joinError?.message || 'Failed to join room')
      setIsLoading(false)
      return
    }

    // Show message if nickname was auto-modified
    if (finalNickname && finalNickname !== nickname.trim()) {
      // You could show a toast notification here
      console.log(
        `Nickname "${nickname.trim()}" was taken. Using "${finalNickname}" instead.`
      )
    }

    // Store session in localStorage
    storePlayerSession(player.id, roomCode.trim().toUpperCase())

    // Redirect to lobby
    router.push(`/r/${roomCode.trim().toUpperCase()}`)
  }

  return (
    <>
      <Header />
      <Container>
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
            Join a Room
          </h1>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Room Code"
                placeholder="Enter 6-character code"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                required
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
              />

              <Input
                label="Your Nickname"
                placeholder="Enter your nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
              />

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {error}
                  </p>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? 'Joining Room...' : 'Join Room'}
              </Button>
            </form>
          </Card>

          <div className="mt-8 text-center">
            <Button href="/" variant="secondary">
              Back to Home
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}

