-- Chess Platform Database Schema Migration
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Student Profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  avatar_url TEXT,
  club_rating INTEGER DEFAULT 1200,
  games_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Rating History (30-day rolling)
CREATE TABLE IF NOT EXISTS rating_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Games
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  opponent_name TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
  opening_name TEXT,
  accuracy_percent DECIMAL(5,2),
  pgn TEXT,
  played_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Puzzle Accuracy by Theme
CREATE TABLE IF NOT EXISTS puzzle_accuracy (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL,
  correct_count INTEGER DEFAULT 0,
  total_count INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, theme)
);

-- 5. Coach Notes
CREATE TABLE IF NOT EXISTS coach_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  coach_id UUID REFERENCES auth.users(id),
  note_content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Achievements (Master list)
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  badge_name TEXT UNIQUE NOT NULL,
  badge_icon TEXT NOT NULL,
  badge_description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Student Achievements (Earned badges)
CREATE TABLE IF NOT EXISTS student_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, achievement_id)
);

-- 8. Class Schedule
CREATE TABLE IF NOT EXISTS class_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  zoom_link TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Class Recordings
CREATE TABLE IF NOT EXISTS class_recordings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration INTEGER,
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Homework
CREATE TABLE IF NOT EXISTS homework (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  puzzle_ids TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Homework Submissions
CREATE TABLE IF NOT EXISTS homework_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  homework_id UUID REFERENCES homework(id) ON DELETE CASCADE,
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(homework_id, student_id)
);

-- 12. Chat Messages (Realtime)
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Tournaments
CREATE TABLE IF NOT EXISTS tournaments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('Swiss', 'RoundRobin')),
  status TEXT NOT NULL CHECK (status IN ('upcoming', 'ongoing', 'completed')),
  start_date TIMESTAMPTZ NOT NULL,
  rounds INTEGER NOT NULL,
  current_round INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Tournament Registrations
CREATE TABLE IF NOT EXISTS tournament_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tournament_id, student_id)
);

-- 15. Tournament Pairings
CREATE TABLE IF NOT EXISTS tournament_pairings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  board_number INTEGER NOT NULL,
  white_player_id UUID REFERENCES student_profiles(id),
  black_player_id UUID REFERENCES student_profiles(id),
  result TEXT CHECK (result IN ('1-0', '0-1', '1/2-1/2', NULL)),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Tournament Standings
CREATE TABLE IF NOT EXISTS tournament_standings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  student_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  points DECIMAL(3,1) DEFAULT 0,
  buchholz_score DECIMAL(5,1) DEFAULT 0,
  games_played INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tournament_id, student_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_rating_history_student ON rating_history(student_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_student ON games(student_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_time ON chat_messages(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_tournament_pairings ON tournament_pairings(tournament_id, round);

-- Enable Realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;

-- Insert 20 Default Achievement Badges
INSERT INTO achievements (badge_name, badge_icon, badge_description) VALUES
  ('First Win', 'Trophy', 'Won your first game'),
  ('Puzzle Solver 50', 'Brain', 'Solved 50 puzzles'),
  ('Puzzle Master 100', 'Lightbulb', 'Solved 100 puzzles'),
  ('Puzzle Legend 500', 'Crown', 'Solved 500 puzzles'),
  ('Opening Scholar', 'BookOpen', 'Mastered 10 openings'),
  ('Middlegame Tactician', 'Zap', 'Completed 20 middlegame drills'),
  ('Endgame Expert', 'Target', 'Mastered 15 endgame positions'),
  ('7-Day Streak', 'Flame', 'Practiced 7 days in a row'),
  ('30-Day Streak', 'Award', 'Practiced 30 days in a row'),
  ('Perfect Week', 'Star', '100% puzzle accuracy for a week'),
  ('Tournament Champion', 'Medal', 'Won a tournament'),
  ('Swiss Master', 'Flag', 'Completed 5 Swiss tournaments'),
  ('Rapid Player', 'Clock', 'Played 20 rapid games'),
  ('Blitz Specialist', 'Rocket', 'Played 50 blitz games'),
  ('Checkmate Artist', 'Sparkles', 'Delivered 100 checkmates'),
  ('Comeback King', 'TrendingUp', 'Won from a losing position'),
  ('Accuracy Hero 95%', 'Check', 'Achieved 95%+ accuracy in a game'),
  ('Game Reviewer', 'Eye', 'Reviewed 25 games'),
  ('Class Attendee', 'GraduationCap', 'Attended 10 classes'),
  ('Homework Hero', 'ClipboardCheck', 'Completed 20 homework assignments')
ON CONFLICT (badge_name) DO NOTHING;

-- Sample data for testing (optional - remove if not needed)
-- Create a sample student profile linked to the first auth user
-- You'll need to replace the user_id with an actual auth.users id after user signs up
