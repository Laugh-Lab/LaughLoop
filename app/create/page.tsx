'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import QRCode from '@/components/ui/QRCode'
import { createRoom } from '@/lib/db/rooms'
import { storePlayerSession } from '@/lib/storage'

export default function CreatePage() {
  const router = useRouter()
  const [roomCode, setRoomCode] = useState<string | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [pack, setPack] = useState('Classic Pack')
  const [sessionLength, setSessionLength] = useState('10 minutes')
  const [nickname, setNickname] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    if (!nickname.trim()) {
      setError('Please enter a nickname')
      setIsLoading(false)
      return
    }

    // Parse session length to minutes
    const sessionMinutes = parseInt(sessionLength.split(' ')[0])

    const { room, player, error: createError } = await createRoom({
      pack,
      sessionLength: sessionMinutes,
      hostNickname: nickname.trim(),
    })

    if (createError || !room || !player) {
      setError(createError?.message || 'Failed to create room')
      setIsLoading(false)
      return
    }

    // Store session in localStorage
    storePlayerSession(player.id, room.code)

    setRoomCode(room.code)
    setPlayerId(player.id)
    setIsLoading(false)
  }

  if (roomCode) {
    const roomUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/r/${roomCode}`
    return (
      <>
        <Header />
        <Container>
          <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
              Room Created!
            </h1>

            <Card className="mb-6">
              <div className="text-center space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Room Code
                  </label>
                  <div className="text-5xl font-mono font-bold text-purple-600 dark:text-purple-400 tracking-widest">
                    {roomCode}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-3 text-gray-700 dark:text-gray-300">
                    Share QR Code
                  </label>
                  <div className="flex justify-center">
                    <QRCode value={roomUrl} size={200} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Room URL
                  </label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <code className="text-sm text-gray-900 dark:text-gray-100 break-all">
                      {roomUrl}
                    </code>
                  </div>
                </div>
              </div>
            </Card>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                href={`/r/${roomCode}`}
                variant="primary"
                className="flex-1"
              >
                Go to Lobby
              </Button>
              <Button href="/" variant="secondary" className="flex-1">
                Back to Home
              </Button>
            </div>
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
          <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
            Create a Room
          </h1>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Your Nickname"
                placeholder="Enter your nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
              />

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Choose Pack
                </label>
                <select
                  value={pack}
                  onChange={(e) => setPack(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option>Classic Pack</option>
                  <option>NSFW Pack</option>
                  <option>Family Pack</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Session Length
                </label>
                <select
                  value={sessionLength}
                  onChange={(e) => setSessionLength(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option>5 minutes</option>
                  <option>10 minutes</option>
                  <option>15 minutes</option>
                  <option>20 minutes</option>
                </select>
              </div>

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
                {isLoading ? 'Creating Room...' : 'Create Room'}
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

