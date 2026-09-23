import { useCallback, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  BookOpen, Brain, CalendarDays, ClipboardList, Crown, Cpu, Home, Info, Puzzle, Swords, Trophy, Search,
} from 'lucide-react'
import AppShell from '@/components/layout/AppShell'
import { useAuthStore } from '@/store/authStore'
import { useChessStore } from '@/store/useChessStore'
import { getActiveGame } from '@/lib/dashboard'
import { useSubscription } from '@/lib/realtime'

const NAV = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/classes', label: 'Classes & Chat', icon: CalendarDays },
  { to: '/tournaments', label: 'Tournaments', icon: Trophy },
  { to: '/puzzles', label: 'Puzzles', icon: Puzzle },
  { to: '/openings', label: 'Openings', icon: BookOpen },
  { to: '/middlegame', label: 'Middlegame', icon: Brain },
  { to: '/endgame', label: 'Endgame', icon: Crown },
  { to: '/play', label: 'Play vs Computer', icon: Cpu },
  { to: '/review', label: 'Game Review', icon: Search },
  { to: '/about', label: 'About', icon: Info },
]

/** Student area: keeps track of the student's live tournament game and announces new ones. */
export default function StudentShell() {
  const user = useAuthStore((s) => s.user)
  const { activeGame, setActiveGame } = useChessStore()
  const location = useLocation()

  const refreshActiveGame = useCallback(() => {
    getActiveGame().then(setActiveGame).catch(() => {})
  }, [setActiveGame])

  useEffect(() => {
    refreshActiveGame()
  }, [refreshActiveGame, location.pathname])

  // The server tells us when a tournament game starts for this student.
  useSubscription('/user/queue/games', refreshActiveGame)

  const onGamePage = activeGame && location.pathname === `/games/${activeGame.id}`
  const banner =
    activeGame && !onGamePage ? (
      <div className="bg-primary text-primary-foreground px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-medium">
          <Swords className="w-4 h-4" />
          Your game {activeGame.tournamentName ? `in ${activeGame.tournamentName}` : ''} is live — your clock may
          be running.
        </span>
        <Link to={`/games/${activeGame.id}`} className="rounded bg-primary-foreground text-primary px-3 py-1 text-sm font-semibold">
          Go to game
        </Link>
      </div>
    ) : null

  return <AppShell nav={NAV} banner={banner} subtitle={user?.student?.batchName} />
}
