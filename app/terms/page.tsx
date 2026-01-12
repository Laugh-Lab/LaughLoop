import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'

export default function TermsPage() {
  return (
    <>
      <Header />
      <Container>
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
            Terms of Service
          </h1>

          <Card>
            <div className="prose dark:prose-invert max-w-none">
              <p className="text-gray-600 dark:text-gray-400">
                This is a placeholder terms of service. Please update with your
                actual terms of service content.
              </p>
              <p className="text-gray-600 dark:text-gray-400 mt-4">
                By using LaughLoop, you agree to these terms. This section will
                contain the full terms and conditions of use.
              </p>
            </div>
          </Card>

          <div className="mt-8 text-center">
            <a
              href="/"
              className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
            >
              ← Back to Home
            </a>
          </div>
        </div>
      </Container>
    </>
  )
}

