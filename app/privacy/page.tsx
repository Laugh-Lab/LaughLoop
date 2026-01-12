import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <Container>
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
            Privacy Policy
          </h1>

          <Card>
            <div className="prose dark:prose-invert max-w-none">
              <p className="text-gray-600 dark:text-gray-400">
                This is a placeholder privacy policy. Please update with your
                actual privacy policy content.
              </p>
              <p className="text-gray-600 dark:text-gray-400 mt-4">
                Your privacy is important to us. This section will contain
                information about how we collect, use, and protect your personal
                information.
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

