import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'

interface RecapPageProps {
  params: {
    code: string
  }
}

export default function RecapPage({ params }: RecapPageProps) {
  const { code } = params

  // Mock recap data
  const highlights = [
    {
      prompt: 'What would be the worst thing to hear as you are going under anesthesia?',
      winner: 'Alice',
      answer: 'See you on the other side... maybe',
      votes: 5,
    },
    {
      prompt: 'What is the worst thing to say during a job interview?',
      winner: 'Bob',
      answer: 'I already have another offer',
      votes: 4,
    },
  ]

  return (
    <>
      <Header />
      <Container>
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 text-gray-900 dark:text-white">
              Game Recap
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Room: <span className="font-mono text-purple-600">{code}</span>
            </p>
          </div>

          <div className="space-y-6 mb-8">
            {highlights.map((highlight, idx) => (
              <Card key={idx}>
                <div className="mb-4">
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                    Round {idx + 1}
                  </div>
                  <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                    {highlight.prompt}
                  </h3>
                  <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg mb-3">
                    <div className="text-sm text-purple-700 dark:text-purple-300 mb-1">
                      Winner: {highlight.winner}
                    </div>
                    <div className="text-gray-900 dark:text-white font-medium">
                      {highlight.answer}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      {highlight.votes} votes
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button href="/" variant="primary">
              Create New Room
            </Button>
            <Button href={`/r/${code}`} variant="outline">
              Play Again
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}

