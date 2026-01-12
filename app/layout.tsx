import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'LaughLoop - Party Room Games',
  description: 'Create and join party rooms for fun interactive games',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}

