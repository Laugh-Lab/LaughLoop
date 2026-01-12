import Link from 'next/link'

export default function Header() {
  return (
    <header className="w-full border-b border-gray-200 dark:border-gray-800">
      <div className="container mx-auto px-4 py-4">
        <Link href="/" className="text-2xl font-bold text-purple-600">
          LaughLoop
        </Link>
      </div>
    </header>
  )
}

