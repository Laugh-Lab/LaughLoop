# Database Setup Guide

## Quick Fix for 404 Errors

If you're seeing 404 errors like:
```
GET https://your-project.supabase.co/rest/v1/rooms?select=code&code=eq.XXXXXX 404 (Not Found)
```

This means the database tables haven't been created yet. Follow these steps:

## Step 1: Run the Database Schema

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Click on **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy the **entire contents** of `supabase/schema.sql` from this repository
6. Paste it into the SQL Editor
7. Click **Run** (or press Ctrl+Enter)

This will create all the necessary tables:
- `rooms`
- `players`
- `rounds`
- `submissions`
- `votes`

## Step 2: Run the Database Functions

1. Still in the SQL Editor, create a new query
2. Copy the contents of `supabase/functions.sql`
3. Paste and run it

This creates the `increment_player_points` function needed for scoring.

## Step 3: Enable Realtime (Optional but Recommended)

1. Go to **Database** → **Replication** in the Supabase dashboard
2. Enable replication for these tables:
   - `rooms`
   - `players`
   - `rounds`
   - `submissions`
   - `votes`

This enables real-time updates across all clients.

## Step 4: Verify Setup

1. Go back to **SQL Editor**
2. Run this query to verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('rooms', 'players', 'rounds', 'submissions', 'votes');
```

You should see all 5 tables listed.

## Step 5: Test the Connection

1. Make sure your `.env.local` file has your Supabase credentials
2. Restart your dev server: `pnpm dev`
3. Visit `http://localhost:3000/test-supabase` to verify the connection

## Troubleshooting

### Still getting 404 errors?

1. **Check your `.env.local` file** - Make sure the URL and key are correct
2. **Verify tables exist** - Run the verification query above
3. **Check RLS policies** - The schema includes public access policies, but verify they were created
4. **Restart your dev server** - Sometimes Next.js needs a restart after env changes

### RLS Policy Issues?

If you get permission errors, check that the RLS policies were created. You can verify with:

```sql
SELECT * FROM pg_policies WHERE tablename IN ('rooms', 'players', 'rounds', 'submissions', 'votes');
```

### Missing Function Error?

If you see errors about `increment_player_points`, make sure you ran `supabase/functions.sql`.

## Need Help?

- Check the Supabase logs in the dashboard under **Logs** → **Postgres Logs**
- Verify your API keys in **Settings** → **API**
- Make sure your project is active (not paused)

