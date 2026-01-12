'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import Container from '@/components/layout/Container'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'

interface ConnectionStatus {
  status: 'checking' | 'success' | 'error'
  message: string
  details?: string
}

export default function TestSupabasePage() {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>({
      status: 'checking',
      message: 'Checking Supabase connection...',
    })
  const [envVars, setEnvVars] = useState({
    url: false,
    key: false,
  })

  useEffect(() => {
    // Check if env vars are set
    const url = !!process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    setEnvVars({ url, key })

    if (!url || !key) {
      setConnectionStatus({
        status: 'error',
        message: 'Environment variables not configured',
        details: `URL: ${url ? '✓' : '✗'}, Key: ${key ? '✓' : '✗'}`,
      })
      return
    }

    // Test connection
    const testConnection = async () => {
      try {
        // Dynamically import to avoid errors if env vars are missing
        const { supabase } = await import('@/lib/supabaseClient')
        const { data, error } = await supabase.from('_test').select('*').limit(1)

        // We expect this to fail with a table not found error, which means connection works
        if (error) {
          if (error.code === 'PGRST116' || error.message.includes('relation')) {
            // Table doesn't exist, but connection is working
            setConnectionStatus({
              status: 'success',
              message: 'Supabase connection successful!',
              details: 'Connected to Supabase. The test table does not exist, which is expected.',
            })
          } else {
            throw error
          }
        } else {
          setConnectionStatus({
            status: 'success',
            message: 'Supabase connection successful!',
            details: 'Connected and able to query Supabase.',
          })
        }
      } catch (err) {
        setConnectionStatus({
          status: 'error',
          message: 'Failed to connect to Supabase',
          details:
            err instanceof Error ? err.message : 'Unknown error occurred',
        })
      }
    }

    testConnection()
  }, [])

  const getStatusColor = () => {
    switch (connectionStatus.status) {
      case 'success':
        return 'text-green-600 dark:text-green-400'
      case 'error':
        return 'text-red-600 dark:text-red-400'
      default:
        return 'text-gray-600 dark:text-gray-400'
    }
  }

  const getStatusBg = () => {
    switch (connectionStatus.status) {
      case 'success':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      case 'error':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      default:
        return 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
    }
  }

  return (
    <>
      <Header />
      <Container>
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center text-gray-900 dark:text-white">
            Supabase Connection Test
          </h1>

          <Card className={`mb-6 border-2 ${getStatusBg()}`}>
            <div className="space-y-4">
              <div>
                <h2
                  className={`text-xl font-semibold mb-2 ${getStatusColor()}`}
                >
                  {connectionStatus.status === 'checking' && '⏳ '}
                  {connectionStatus.status === 'success' && '✓ '}
                  {connectionStatus.status === 'error' && '✗ '}
                  {connectionStatus.message}
                </h2>
                {connectionStatus.details && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {connectionStatus.details}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                  Environment Variables:
                </h3>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        envVars.url
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {envVars.url ? '✓' : '✗'}
                    </span>
                    <code className="text-gray-600 dark:text-gray-400">
                      NEXT_PUBLIC_SUPABASE_URL
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        envVars.key
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {envVars.key ? '✓' : '✗'}
                    </span>
                    <code className="text-gray-600 dark:text-gray-400">
                      NEXT_PUBLIC_SUPABASE_ANON_KEY
                    </code>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <div className="text-center">
            <Button href="/" variant="secondary">
              Back to Home
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}

