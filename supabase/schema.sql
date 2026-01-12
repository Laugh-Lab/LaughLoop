-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Rooms table
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  pack TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'playing', 'finished')),
  current_round_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Players table
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  avatar TEXT,
  is_host BOOLEAN NOT NULL DEFAULT false,
  points INTEGER NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(room_id, nickname) -- Prevent duplicate nicknames in same room
);

-- Rounds table
CREATE TABLE rounds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  round_type TEXT NOT NULL CHECK (round_type IN ('caption', 'wyr', 'most_likely')),
  prompt JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voting', 'revealed')),
  time_limit INTEGER NOT NULL DEFAULT 60,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  round_number INTEGER NOT NULL
);

-- Submissions table
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  payload JSONB NOT NULL, -- Contains: text, choice, or targetId depending on round_type
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(round_id, player_id) -- Each player can only submit once per round
);

-- Votes table
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  voter_player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  payload JSONB NOT NULL, -- Contains: submissionId, choice, or targetId
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(round_id, voter_player_id) -- Each player can only vote once per round
);

-- Foreign key for rooms.current_round_id
ALTER TABLE rooms
  ADD CONSTRAINT fk_rooms_current_round
  FOREIGN KEY (current_round_id) REFERENCES rounds(id) ON DELETE SET NULL;

-- Indexes for performance
CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_rooms_status ON rooms(status);
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_players_room_id_nickname ON players(room_id, nickname);
CREATE INDEX idx_rounds_room_id ON rounds(room_id);
CREATE INDEX idx_rounds_status ON rounds(status);
CREATE INDEX idx_rounds_room_id_status ON rounds(room_id, status);
CREATE INDEX idx_submissions_round_id ON submissions(round_id);
CREATE INDEX idx_submissions_player_id ON submissions(player_id);
CREATE INDEX idx_submissions_round_id_player_id ON submissions(round_id, player_id);
CREATE INDEX idx_votes_round_id ON votes(round_id);
CREATE INDEX idx_votes_voter_player_id ON votes(voter_player_id);
CREATE INDEX idx_votes_round_id_voter ON votes(round_id, voter_player_id);

-- Row Level Security (RLS)
-- NOTE: Without Supabase Auth, RLS is limited. We're using a "room code + player id" model.
-- For MVP, we allow public access but this means ANYONE with a room code can access the room.
-- In production, you should implement proper authentication.

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for MVP (Public Access)
-- These policies allow anyone to read/write if they know the room code.
-- This is acceptable for MVP but NOT secure for production.

-- Rooms: Allow public read/write (anyone with room code can access)
CREATE POLICY "Allow public read on rooms" ON rooms
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on rooms" ON rooms
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on rooms" ON rooms
  FOR UPDATE USING (true);

-- Players: Allow public read/write for players in rooms
CREATE POLICY "Allow public read on players" ON players
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on players" ON players
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on players" ON players
  FOR UPDATE USING (true);

-- Rounds: Allow public read/write
CREATE POLICY "Allow public read on rounds" ON rounds
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on rounds" ON rounds
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on rounds" ON rounds
  FOR UPDATE USING (true);

-- Submissions: Allow public read/write
CREATE POLICY "Allow public read on submissions" ON submissions
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on submissions" ON submissions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on submissions" ON submissions
  USING (true);

-- Votes: Allow public read/write
CREATE POLICY "Allow public read on votes" ON votes
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on votes" ON votes
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on votes" ON votes
  USING (true);

-- Helper function to generate unique room codes
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Excludes confusing chars (0, O, I, 1)
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  
  -- Check if code already exists (very unlikely with 6 chars, but be safe)
  WHILE EXISTS (SELECT 1 FROM rooms WHERE code = result) LOOP
    result := '';
    FOR i IN 1..6 LOOP
      result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
  END LOOP;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

