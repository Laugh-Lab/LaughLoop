# LaughLoop

A realtime party-room web app for interactive games with friends.

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Supabase** (Backend as a Service)
- **ESLint** + **Prettier**

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm/yarn
- A Supabase account and project ([sign up here](https://supabase.com))

### Installation

1. Clone the repository and install dependencies:

```bash
pnpm install
```

2. Set up environment variables:

Create a `.env.local` file in the root directory:

```bash
# Supabase Configuration
# Get these values from your Supabase project settings: https://app.supabase.com/project/_/settings/api

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

To get your Supabase credentials:
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Create a new project or select an existing one
3. Navigate to **Settings** → **API**
4. Copy the **Project URL** and **anon/public** key
5. Paste them into your `.env.local` file

3. Set up the database schema:

In your Supabase dashboard:
1. Go to **SQL Editor**
2. Open the file `supabase/schema.sql` from this repository
3. Copy and paste the entire SQL script into the SQL Editor
4. Click **Run** to execute the schema

This will create all necessary tables, indexes, and RLS policies for the MVP.

4. Test your Supabase connection:

```bash
pnpm dev
```

Then navigate to `http://localhost:3000/test-supabase` to verify your connection is working.

5. Run the development server:

```bash
pnpm dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Landing page (/)
│   ├── create/            # Create room page
│   ├── join/              # Join room page
│   ├── r/[code]/          # Room routes
│   │   ├── page.tsx       # Lobby
│   │   ├── play/          # Game screen
│   │   └── recap/         # Game recap
│   ├── test-supabase/     # Supabase connection test
│   ├── privacy/           # Privacy policy
│   └── terms/             # Terms of service
├── components/
│   ├── layout/            # Layout components
│   └── ui/                # Reusable UI components
├── lib/
│   ├── supabaseClient.ts  # Client-side Supabase client
│   └── supabaseServer.ts  # Server-side Supabase helper
├── supabase/
│   └── schema.sql         # Database schema and migrations
└── public/                # Static assets
```

## Supabase Integration

### Client-Side Usage

For client components, use the `supabase` client from `@/lib/supabaseClient`:

```typescript
import { supabase } from '@/lib/supabaseClient'

// Example: Fetch data
const { data, error } = await supabase.from('table_name').select('*')
```

### Server-Side Usage

For Server Components, Route Handlers, and Server Actions, use the server helper:

```typescript
import { createServerClient } from '@/lib/supabaseServer'

// In a Server Component or Route Handler
const supabase = createServerClient()
const { data, error } = await supabase.from('table_name').select('*')
```

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check code formatting

## Routes

- `/` - Landing page with product explanation and CTAs
- `/create` - Host creates a room (choose pack + session length)
- `/join` - Enter room code and nickname
- `/r/[code]` - Room lobby (list players, host controls)
- `/r/[code]/play` - Game screen (prompt, timer, submit, vote, reveal)
- `/r/[code]/recap` - Highlight reel summary
- `/test-supabase` - Test Supabase connection
- `/privacy` - Privacy policy placeholder
- `/terms` - Terms of service placeholder

## Development

The app uses:
- **TypeScript** for type safety
- **Tailwind CSS** for styling (mobile-first)
- **ESLint** for code quality
- **Prettier** for code formatting
- **Supabase** for backend services (database, realtime, storage)

Components are designed to be reusable and follow a clean component structure.

## Database Schema

The database schema is defined in `supabase/schema.sql`. It includes:

- **rooms**: Game rooms with unique codes
- **players**: Players in each room
- **rounds**: Game rounds with prompts
- **submissions**: Player answers/submissions
- **votes**: Votes on submissions

### Security Note: RLS Policies (MVP)

⚠️ **IMPORTANT**: The current RLS (Row Level Security) policies allow **public read/write access** to all tables. This means:

- ✅ **For MVP**: Anyone with a room code can access and modify room data
- ⚠️ **Security Risk**: This is NOT secure for production
- 🔒 **Production**: You MUST implement proper authentication before deploying

The schema uses a "room code + player id" model without Supabase Auth for the MVP. This allows quick development but has security limitations:

**Current Behavior:**
- Anyone who knows a room code can read all room data
- Anyone can create players, submissions, and votes
- No user authentication or authorization

**For Production:**
- Implement Supabase Auth or custom authentication
- Update RLS policies to check user identity
- Add rate limiting and validation
- Consider adding room passwords or invite-only access

See `supabase/schema.sql` for the current RLS policies and comments.

