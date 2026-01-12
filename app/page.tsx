import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'

export default function Home() {
  return (
    <>
      <Header />
      <Container>
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6 text-gray-900 dark:text-white">
            Welcome to LaughLoop
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Create or join party rooms for fun interactive games with friends
          </p>

          <Card className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
              How it works
            </h2>
            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div>
                <div className="text-3xl font-bold text-purple-600 mb-2">1</div>
                <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">
                  Create or Join
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Host a room or join with a code
                </p>
              </div>
              <div>
                <div className="text-3xl font-bold text-purple-600 mb-2">2</div>
                <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">
                  Play Together
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Answer prompts and vote on responses
                </p>
              </div>
              <div>
                <div className="text-3xl font-bold text-purple-600 mb-2">3</div>
                <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">
                  Have Fun
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Laugh together and see the recap
                </p>
              </div>
            </div>
          </Card>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button href="/create" variant="primary" className="min-w-[200px]">
              Create Room
            </Button>
            <Button href="/join" variant="outline" className="min-w-[200px]">
              Join Room
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}

