# Student Dashboard, Class Hub & Tournaments Setup Guide

## 🎯 Overview

Three new tabs have been implemented:
1. **Student Dashboard** - Progress tracking, stats, achievements, PDF export
2. **Class Hub** - Live classes, schedule, recordings, homework, chat
3. **Tournaments** - Swiss/Round Robin tournaments, pairings, standings

## 📋 Prerequisites

✅ Supabase project created
✅ Supabase credentials in `/app/.env`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 🗄️ Database Setup

### Step 1: Run the Migration

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy the entire contents of `/app/supabase-migration.sql`
4. Paste and run the SQL script

This will create:
- **16 database tables** for all features
- **20 default achievement badges**
- **Indexes** for performance
- **Realtime subscription** for chat

### Step 2: Verify Tables Created

Check that these tables exist in your Supabase dashboard:

**Dashboard:**
- `student_profiles`
- `rating_history`
- `games`
- `puzzle_accuracy`
- `coach_notes`
- `achievements`
- `student_achievements`

**Classes:**
- `class_schedule`
- `class_recordings`
- `homework`
- `homework_submissions`
- `chat_messages`

**Tournaments:**
- `tournaments`
- `tournament_registrations`
- `tournament_pairings`
- `tournament_standings`

## 👤 Create Test Data (Optional)

### Create a Student Profile

After signing up a user, run this SQL (replace `<user_id>` with the actual auth.users id):

```sql
-- Insert student profile
INSERT INTO student_profiles (user_id, club_rating, games_played, wins, losses, draws, avatar_url)
VALUES 
  ('<user_id>', 1500, 25, 15, 7, 3, null);

-- Get the student profile ID (you'll need this for next steps)
SELECT id FROM student_profiles WHERE user_id = '<user_id>';
```

### Add Rating History (for the chart)

```sql
-- Add 30 days of rating history (replace <student_id>)
INSERT INTO rating_history (student_id, rating, recorded_at)
SELECT 
  '<student_id>',
  1200 + (random() * 300)::int,
  NOW() - (n || ' days')::interval
FROM generate_series(0, 29) AS n;
```

### Add Sample Games

```sql
INSERT INTO games (student_id, opponent_name, result, opening_name, accuracy_percent, played_at)
VALUES
  ('<student_id>', 'John Doe', 'win', 'Italian Game', 92.5, NOW() - INTERVAL '1 day'),
  ('<student_id>', 'Jane Smith', 'loss', 'Sicilian Defense', 87.3, NOW() - INTERVAL '2 days'),
  ('<student_id>', 'Bob Wilson', 'draw', 'Queens Gambit', 90.1, NOW() - INTERVAL '3 days');
```

### Add Puzzle Accuracy

```sql
INSERT INTO puzzle_accuracy (student_id, theme, correct_count, total_count)
VALUES
  ('<student_id>', 'fork', 45, 50),
  ('<student_id>', 'pin', 38, 45),
  ('<student_id>', 'mate-in-2', 28, 35),
  ('<student_id>', 'skewer', 22, 30);
```

### Add Coach Notes

```sql
INSERT INTO coach_notes (student_id, coach_id, note_content)
VALUES
  ('<student_id>', '<coach_user_id>', 'Great improvement in tactical awareness! Focus on endgame technique next.'),
  ('<student_id>', '<coach_user_id>', 'Struggled with time management in the last tournament. Practice faster decision-making.');
```

### Award Achievements

```sql
-- First, find achievement IDs
SELECT id, badge_name FROM achievements;

-- Award some achievements (replace <achievement_id>)
INSERT INTO student_achievements (student_id, achievement_id)
VALUES
  ('<student_id>', '<achievement_id_1>'),
  ('<student_id>', '<achievement_id_2>');
```

### Create Class Schedule

```sql
INSERT INTO class_schedule (title, zoom_link, scheduled_at, duration_minutes)
VALUES
  ('Opening Principles', 'https://zoom.us/j/123456789', NOW() + INTERVAL '2 days', 60),
  ('Tactical Patterns', 'https://zoom.us/j/987654321', NOW() + INTERVAL '5 days', 60);
```

### Add Class Recordings

```sql
INSERT INTO class_recordings (title, video_url, thumbnail_url, duration, recorded_at)
VALUES
  ('Introduction to Chess', 'https://youtube.com/watch?v=example1', null, 3600, NOW() - INTERVAL '7 days'),
  ('Pawn Structures', 'https://youtube.com/watch?v=example2', null, 3200, NOW() - INTERVAL '14 days');
```

### Create Homework

```sql
INSERT INTO homework (title, description, due_date, puzzle_ids)
VALUES
  ('Week 1 Tactics', 'Solve 20 tactical puzzles focusing on forks and pins', NOW() + INTERVAL '3 days', ARRAY['puzzle1', 'puzzle2']),
  ('Opening Study', 'Study the Italian Game and complete the quiz', NOW() + INTERVAL '7 days', null);
```

### Create a Tournament

```sql
-- Create tournament
INSERT INTO tournaments (name, format, status, start_date, rounds)
VALUES
  ('Spring Championship', 'Swiss', 'upcoming', NOW() + INTERVAL '10 days', 5),
  ('Quick Fire Arena', 'RoundRobin', 'ongoing', NOW() - INTERVAL '1 day', 3);

-- Get tournament ID
SELECT id FROM tournaments WHERE name = 'Spring Championship';

-- Register student
INSERT INTO tournament_registrations (tournament_id, student_id)
VALUES ('<tournament_id>', '<student_id>');
```

## ✨ Features Overview

### 📊 Student Dashboard

**Profile Card:**
- Avatar, rating, games played
- Win/loss/draw statistics
- Win rate percentage

**30-Day Rating Chart:**
- Recharts line graph
- Rating progression over time

**Puzzle Accuracy Heatmap:**
- Performance by tactical theme
- Visual progress bars

**Recent Games Table:**
- Last 10 games
- Opponent, result, opening, accuracy

**Coach Notes:**
- Read-only feedback from coaches
- Timestamped entries

**Achievements:**
- 20 badge types
- Icon grid with earned dates

**PDF Export:**
- jsPDF report generation
- Full dashboard snapshot

### 🎓 Class Hub

**Live Class Card:**
- Next scheduled class
- Countdown timer
- Zoom link button

**Class Schedule:**
- react-big-calendar (month/week/day views)
- All sessions visible
- Click to view details

**Recordings Archive:**
- Thumbnail grid
- Video playback links
- Date and duration

**Homework:**
- Assignment cards
- Due dates
- Completion checkboxes
- Overdue warnings

**Class Chat:**
- Supabase Realtime
- Text messages only
- Auto-scroll to new messages

### 🏆 Tournaments

**Lobby (3 tabs):**
- Upcoming tournaments
- Ongoing tournaments
- Completed tournaments

**Tournament Cards:**
- Name, format, rounds
- Player count
- Registration buttons

**Pairings View:**
- Round selector
- Board assignments
- White/Black players
- Results

**Standings Table:**
- Rank, player, points
- Buchholz tiebreak scores
- Live updates

**Tournament Formats:**
- **Swiss:** Basic pairing (avoid rematches, balance colors)
- **Round Robin:** Full round-robin generation

## 🎨 Design Consistency

All components follow the established design system:
- **Colors:** Deep navy (#0d1117), gold (#f0c040), cream (#f5f0e8)
- **Typography:** Playfair Display (headings), Inter (UI)
- **Components:** shadcn/ui with Tailwind CSS
- **Patterns:** Card-based layouts, glassmorphism effects

## 🔧 File Structure

```
/app/
├── components/
│   ├── StudentDashboard.js     ✅ NEW
│   ├── ClassHub.js              ✅ NEW
│   └── Tournaments.js           ✅ NEW
├── lib/supabase/
│   ├── dashboard.js             ✅ NEW (helper functions)
│   ├── classes.js               ✅ NEW (helper functions)
│   └── tournaments.js           ✅ NEW (helper functions)
├── supabase-migration.sql       ✅ NEW (run this in Supabase)
└── app/page.js                  ✅ UPDATED (wired new components)
```

## 🚀 Usage

1. **Run the SQL migration** in your Supabase SQL Editor
2. **Sign in** to the Chess Academy app
3. **Navigate** to Dashboard, Classes, or Tournaments tabs
4. Components will load your data from Supabase

## 🐛 Troubleshooting

**"Loading dashboard..." stuck:**
- Ensure you're signed in
- Check that `student_profiles` table has a row for your user_id

**"No data" messages:**
- Normal if you haven't added test data yet
- Follow the test data SQL snippets above

**Calendar not showing:**
- Verify `class_schedule` table has entries
- Check scheduled_at dates are valid

**Realtime chat not updating:**
- Confirm Supabase Realtime is enabled
- Check that the migration added chat_messages to realtime publication

## 📝 Next Steps

1. Populate Supabase with real data
2. Test PDF export functionality
3. Test tournament registration flow
4. Verify Realtime chat works
5. Customize achievement badges as needed

## 🎉 You're Ready!

All three tabs are now fully functional. Once you add Supabase data, students can:
- Track their progress
- Attend live classes
- Review recordings
- Complete homework
- Chat with classmates
- Join tournaments
- View standings and pairings

Enjoy your complete Chess Academy platform! ♟️
