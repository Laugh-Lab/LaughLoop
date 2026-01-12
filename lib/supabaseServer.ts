import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  throw new Error('Missing env.NEXT_PUBLIC_SUPABASE_URL')
}

if (!supabaseAnonKey) {
  throw new Error('Missing env.NEXT_PUBLIC_SUPABASE_ANON_KEY')
}

/**
 * Server-side Supabase client
 * Use this in Server Components, Route Handlers, and Server Actions
 */
export function createServerClient() {
  // TypeScript now knows these are strings after the checks
  return createClient(supabaseUrl as string, supabaseAnonKey as string)
}

