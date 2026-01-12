'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import {
  getRoomByCode,
  getPlayerById,
  getPlayersByRoomId,
  type Player,
} from '@/lib/db/rooms'
import {
  createRound,
  updateRoundStatus,
  submitAnswer,
  submitVote,
  calculateRoundResults,
  advanceGameState,
  getRoundSubmissions,
  getRoundVotes,
  type Round,
  type Submission,
  type Vote,
  type RoundType,
} from '@/lib/db/game'
import { getPlayerSession } from '@/lib/storage'
import { useGameState } from '@/hooks/useGameState'
import { supabase } from '@/lib/supabaseClient'

interface PlayPageProps {
  params: {
    code: string
  }
}

export default function PlayPage({ params }: PlayPageProps) {
  const router = useRouter()
  const { code } = params
  const [room, setRoom] = useState<any>(null)
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number>(0)
  const [submissionText, setSubmissionText] = useState('')
  const [selectedChoice, setSelectedChoice] = useState<'A' | 'B' | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [mySubmission, setMySubmission] = useState<Submission | null>(null)
  const [myVote, setMyVote] = useState<Vote | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      const session = getPlayerSession()
      if (!session.playerId || !session.roomCode) {
        router.push(`/r/${code}`)
        return
      }

      const { room: roomData } = await getRoomByCode(code)
      if (!roomData) {
        router.push(`/r/${code}`)
        return
      }

      setRoom(roomData)

      const { player } = await getPlayerById(session.playerId)
      if (player) {
        setCurrentPlayer(player)
      }

      // Load players for most_likely rounds
      const { players: playersData } = await getPlayersByRoomId(roomData.id)
      setPlayers(playersData || [])

      setIsLoading(false)
    }

    loadData()
  }, [code, router])

  // Use game state hook for realtime updates (must be after room is loaded)
  const gameState = useGameState({
    roomId: room?.id || '',
    onStateChange: async (state) => {
      if (state.round) {
        // Calculate time remaining
        if (state.round.started_at) {
          const elapsed =
            (Date.now() - new Date(state.round.started_at).getTime()) / 1000
          const remaining = Math.max(0, state.round.time_limit - elapsed)
          setTimeRemaining(Math.floor(remaining))
        }

        // Check if player has submitted
        if (currentPlayer) {
          const mySub = state.submissions.find(
            (s) => s.player_id === currentPlayer.id
          )
          setMySubmission(mySub || null)

          // Check if player has voted
          if (state.round.status === 'voting' || state.round.status === 'revealed') {
            const myV = state.votes.find(
              (v) => v.voter_player_id === currentPlayer.id
            )
            setMyVote(myV || null)
          }
        }
      }
    },
  })

  // Timer countdown
  useEffect(() => {
    if (!gameState.round || gameState.round.status !== 'active') return

    const interval = setInterval(() => {
      if (gameState.round?.started_at) {
        const elapsed =
          (Date.now() - new Date(gameState.round.started_at).getTime()) / 1000
        const remaining = Math.max(0, gameState.round.time_limit - elapsed)
        setTimeRemaining(Math.floor(remaining))

        // Auto-advance to voting when time runs out (host only)
        if (remaining <= 0 && currentPlayer?.is_host) {
          handleAdvanceToVoting()
        }
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [gameState.round, currentPlayer?.is_host])

  const handleStartRound = async (roundType: RoundType) => {
    if (!currentPlayer?.is_host || !room) return

    setIsLoading(true)
    const { round, error } = await createRound(room.id, roundType, 60)

    if (error) {
      setError(error.message)
      setIsLoading(false)
      return
    }

    setIsLoading(false)
  }

  const handleAdvanceToVoting = async () => {
    if (!currentPlayer?.is_host || !gameState.round) return

    await updateRoundStatus(gameState.round.id, 'voting')
  }

  const handleRevealResults = async () => {
    if (!currentPlayer?.is_host || !gameState.round) return

    // Calculate results
    await calculateRoundResults(gameState.round.id)
    await updateRoundStatus(gameState.round.id, 'revealed')
  }

  const handleNextRound = async () => {
    if (!currentPlayer?.is_host || !room) return

    await advanceGameState(room.id, 'next_round')
  }

  const handleFinishGame = async () => {
    if (!currentPlayer?.is_host || !room) return

    await advanceGameState(room.id, 'finish')
    router.push(`/r/${code}/recap`)
  }

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!gameState.round || !currentPlayer || mySubmission) return

    let payload: any

    if (gameState.round.round_type === 'caption') {
      if (!submissionText.trim()) return
      payload = { text: submissionText.trim() }
    } else if (gameState.round.round_type === 'wyr') {
      if (!selectedChoice) return
      payload = { choice: selectedChoice }
    } else {
      // most_likely - handled separately
      return
    }

    const { submission, error } = await submitAnswer(
      gameState.round.id,
      currentPlayer.id,
      payload
    )

    if (error) {
      setError(error.message)
      return
    }

    setMySubmission(submission)
    setSubmissionText('')
  }

  const handleSubmitVote = async (submissionId?: string, targetId?: string) => {
    if (!gameState.round || !currentPlayer || myVote) return

    let payload: any

    if (gameState.round.round_type === 'caption' || gameState.round.round_type === 'wyr') {
      if (!submissionId) return
      payload = { submissionId }
    } else {
      // most_likely
      if (!targetId) return
      payload = { targetId }
    }

    const { vote, error } = await submitVote(
      gameState.round.id,
      currentPlayer.id,
      payload
    )

    if (error) {
      setError(error.message)
      return
    }

    setMyVote(vote)
  }

  const handleMostLikelySubmit = async (targetId: string) => {
    if (!gameState.round || !currentPlayer) return

    // For most_likely, submission and vote are the same
    const { submission, error: subError } = await submitAnswer(
      gameState.round.id,
      currentPlayer.id,
      { targetId }
    )

    if (subError) {
      setError(subError.message)
      return
    }

    setMySubmission(submission)
  }

  if (isLoading || !room || !currentPlayer) {
    return (
      <>
        <Header />
        <Container>
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-gray-600 dark:text-gray-400">Loading game...</p>
          </div>
        </Container>
      </>
    )
  }

  // Game state: lobby
  if (room.status === 'lobby' || !gameState.round) {
    if (!currentPlayer.is_host) {
      return (
        <>
          <Header />
          <Container>
            <div className="max-w-2xl mx-auto text-center">
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Waiting for host to start the game...
              </p>
              <Button href={`/r/${code}`} variant="secondary">
                Back to Lobby
              </Button>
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
            <h1 className="text-3xl font-bold mb-8 text-center text-gray-900 dark:text-white">
              Start Game
            </h1>

            <div className="grid gap-4">
              <Card>
                <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                  Caption Clash
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Players write funny captions for prompts
                </p>
                <Button
                  onClick={() => handleStartRound('caption')}
                  variant="primary"
                  className="w-full"
                  disabled={isLoading}
                >
                  Start Caption Round
                </Button>
              </Card>

              <Card>
                <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                  Would You Rather
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Players choose between two options
                </p>
                <Button
                  onClick={() => handleStartRound('wyr')}
                  variant="primary"
                  className="w-full"
                  disabled={isLoading}
                >
                  Start WYR Round
                </Button>
              </Card>

              <Card>
                <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                  Most Likely To
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Players vote on who is most likely to...
                </p>
                <Button
                  onClick={() => handleStartRound('most_likely')}
                  variant="primary"
                  className="w-full"
                  disabled={isLoading}
                >
                  Start Most Likely Round
                </Button>
              </Card>
            </div>

            <div className="mt-6 text-center">
              <Button href={`/r/${code}`} variant="secondary">
                Back to Lobby
              </Button>
            </div>
          </div>
        </Container>
      </>
    )
  }

  const round = gameState.round
  const prompt = round.prompt

  // Render based on round status
  return (
    <>
      <Header />
      <Container>
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-6">
            <div className="inline-block bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Round {round.round_number} • {round.round_type}
            </div>
            {round.status === 'active' && (
              <div className="text-2xl font-bold text-gray-400 mb-2">
                {Math.floor(timeRemaining / 60)}:
                {String(timeRemaining % 60).padStart(2, '0')}
              </div>
            )}
          </div>

          {error && (
            <Card className="mb-6 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </Card>
          )}

          {/* ROUND ACTIVE - Submissions */}
          {round.status === 'active' && (
            <>
              <Card className="mb-6">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
                  {round.round_type === 'caption' && prompt.text}
                  {round.round_type === 'wyr' && (
                    <>
                      Would you rather...
                      <br />
                      <span className="text-purple-600 dark:text-purple-400">
                        A: {prompt.optionA}
                      </span>
                      <br />
                      <span className="text-purple-600 dark:text-purple-400">
                        B: {prompt.optionB}
                      </span>
                    </>
                  )}
                  {round.round_type === 'most_likely' && prompt.text}
                </h2>
              </Card>

              {round.round_type === 'caption' && (
                <Card>
                  {mySubmission ? (
                    <div className="text-center">
                      <p className="text-green-600 dark:text-green-400 mb-4">
                        ✓ Answer submitted!
                      </p>
                      <p className="text-gray-900 dark:text-white">
                        {mySubmission.payload.text}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitAnswer} className="space-y-4">
                      <Input
                        label="Your Caption"
                        placeholder="Type your funny response..."
                        value={submissionText}
                        onChange={(e) => setSubmissionText(e.target.value)}
                        required
                      />
                      <Button type="submit" variant="primary" className="w-full">
                        Submit Answer
                      </Button>
                    </form>
                  )}
                </Card>
              )}

              {round.round_type === 'wyr' && (
                <Card>
                  {mySubmission ? (
                    <div className="text-center">
                      <p className="text-green-600 dark:text-green-400">
                        ✓ You chose: {mySubmission.payload.choice}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <button
                        onClick={async () => {
                          const { submission, error } = await submitAnswer(
                            round.id,
                            currentPlayer.id,
                            { choice: 'A' }
                          )
                          if (submission) {
                            setMySubmission(submission)
                          } else if (error) {
                            setError(error.message)
                          }
                        }}
                        className="w-full p-6 text-left bg-gray-50 dark:bg-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg border-2 border-transparent hover:border-purple-500 transition-colors"
                      >
                        <div className="font-semibold text-purple-600 dark:text-purple-400 mb-2">
                          Option A
                        </div>
                        <div className="text-gray-900 dark:text-white">
                          {prompt.optionA}
                        </div>
                      </button>
                      <button
                        onClick={async () => {
                          const { submission, error } = await submitAnswer(
                            round.id,
                            currentPlayer.id,
                            { choice: 'B' }
                          )
                          if (submission) {
                            setMySubmission(submission)
                          } else if (error) {
                            setError(error.message)
                          }
                        }}
                        className="w-full p-6 text-left bg-gray-50 dark:bg-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg border-2 border-transparent hover:border-purple-500 transition-colors"
                      >
                        <div className="font-semibold text-purple-600 dark:text-purple-400 mb-2">
                          Option B
                        </div>
                        <div className="text-gray-900 dark:text-white">
                          {prompt.optionB}
                        </div>
                      </button>
                    </div>
                  )}
                </Card>
              )}

              {round.round_type === 'most_likely' && (
                <Card>
                  {mySubmission ? (
                    <div className="text-center">
                      <p className="text-green-600 dark:text-green-400">
                        ✓ Vote submitted!
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                        Who is most likely to...
                      </h3>
                      <div className="space-y-2">
                        {players
                          .filter((p) => p.id !== currentPlayer.id)
                          .map((player) => (
                            <button
                              key={player.id}
                              onClick={() => handleMostLikelySubmit(player.id)}
                              className="w-full p-4 text-left bg-gray-50 dark:bg-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg border-2 border-transparent hover:border-purple-500 transition-colors"
                            >
                              {player.nickname}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}

              {currentPlayer.is_host && (
                <div className="mt-6">
                  <Button
                    onClick={handleAdvanceToVoting}
                    variant="primary"
                    className="w-full"
                  >
                    Advance to Voting
                  </Button>
                </div>
              )}
            </>
          )}

          {/* VOTING */}
          {round.status === 'voting' && (
            <>
              <Card className="mb-6">
                <h2 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
                  Vote for your favorite!
                </h2>
              </Card>

              {round.round_type === 'caption' && (
                <Card>
                  {myVote ? (
                    <p className="text-green-600 dark:text-green-400 text-center">
                      ✓ Vote submitted!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {gameState.submissions.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => handleSubmitVote(sub.id)}
                          className="w-full p-4 text-left bg-gray-50 dark:bg-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg border-2 border-transparent hover:border-purple-500 transition-colors"
                        >
                          {sub.payload.text}
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {round.round_type === 'wyr' && (
                <Card>
                  {myVote ? (
                    <p className="text-green-600 dark:text-green-400 text-center">
                      ✓ Vote submitted!
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">
                          Option A: {prompt.optionA}
                        </h3>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {
                            gameState.submissions.filter(
                              (s) => s.payload.choice === 'A'
                            ).length
                          }{' '}
                          votes
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">
                          Option B: {prompt.optionB}
                        </h3>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {
                            gameState.submissions.filter(
                              (s) => s.payload.choice === 'B'
                            ).length
                          }{' '}
                          votes
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              )}

              {round.round_type === 'most_likely' && (
                <Card>
                  <p className="text-gray-600 dark:text-gray-400 text-center">
                    Votes are being counted...
                  </p>
                </Card>
              )}

              {currentPlayer.is_host && (
                <div className="mt-6">
                  <Button
                    onClick={handleRevealResults}
                    variant="primary"
                    className="w-full"
                  >
                    Reveal Results
                  </Button>
                </div>
              )}
            </>
          )}

          {/* REVEALED */}
          {round.status === 'revealed' && (
            <>
              <Card className="mb-6">
                <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
                  Results
                </h2>
                <div className="p-4 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <div className="font-semibold text-purple-900 dark:text-purple-100">
                    Winner!
                  </div>
                  <div className="text-gray-900 dark:text-white">
                    (Results calculation coming soon)
                  </div>
                </div>
              </Card>

              {currentPlayer.is_host && (
                <div className="space-y-4">
                  <Button
                    onClick={handleNextRound}
                    variant="primary"
                    className="w-full"
                  >
                    Next Round
                  </Button>
                  <Button
                    onClick={handleFinishGame}
                    variant="outline"
                    className="w-full"
                  >
                    Finish Game
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Container>
    </>
  )
}
