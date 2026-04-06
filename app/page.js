'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useChessStore } from '@/store/useChessStore'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import AuthModal from '@/components/AuthModal'
import ChessBoard from '@/components/ChessBoard'
import {
  LayoutDashboard,
  GraduationCap,
  Puzzle,
  RefreshCcw,
  BookOpen,
  Target,
  Flag,
  Trophy,
  Swords,
  Crown,
  LogOut,
  User
} from 'lucide-react'

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'classes', label: 'Classes', icon: GraduationCap },
  { id: 'puzzles', label: 'Puzzles', icon: Puzzle },
  { id: 'review', label: 'Review', icon: RefreshCcw },
  { id: 'openings', label: 'Openings', icon: BookOpen },
  { id: 'middlegame', label: 'Middlegame', icon: Target },
  { id: 'endgame', label: 'Endgame', icon: Flag },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'play', label: 'Play', icon: Swords }
]

export default function App() {
  const [activeTab, setActiveTab] = useState('puzzles')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  
  const currentUser = useChessStore((state) => state.currentUser)
  const setCurrentUser = useChessStore((state) => state.setCurrentUser)
  const clearUser = useChessStore((state) => state.clearUser)
  const activeGame = useChessStore((state) => state.activeGame)
  const puzzleSession = useChessStore((state) => state.puzzleSession)
  const trainerSession = useChessStore((state) => state.trainerSession)
  const tournamentState = useChessStore((state) => state.tournamentState)

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setCurrentUser(session.user)
      }
    }
    checkSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser(session.user)
      } else {
        clearUser()
      }
    })

    return () => subscription.unsubscribe()
  }, [setCurrentUser, clearUser])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    clearUser()
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'puzzles':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-6 font-['Playfair_Display']">Puzzle Training</h2>
            <div className="flex gap-8 items-start">
              <ChessBoard fen="start" />
              <div className="bg-[#161b22] rounded-lg p-6 border border-[#30363d] min-w-[250px]">
                <h3 className="text-[#f0c040] font-semibold mb-4">Session Stats</h3>
                <div className="space-y-3 text-[#f5f0e8]">
                  <div className="flex justify-between">
                    <span className="text-[#8b949e]">Puzzle:</span>
                    <span>{puzzleSession.puzzle || 'None'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8b949e]">Attempts:</span>
                    <span>{puzzleSession.attempts}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8b949e]">Streak:</span>
                    <span className="text-[#f0c040] font-bold">{puzzleSession.streak}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )

      case 'dashboard':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Dashboard</h2>
            <p className="text-[#8b949e]">// TODO: Dashboard - User stats, progress charts, recent activity</p>
          </div>
        )

      case 'classes':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Classes</h2>
            <p className="text-[#8b949e]">// TODO: Classes - Video lessons, curriculum, progress tracking</p>
          </div>
        )

      case 'review':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Review</h2>
            <p className="text-[#8b949e]">// TODO: Review - Analyze past games, Stockfish evaluation</p>
          </div>
        )

      case 'openings':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Openings</h2>
            <p className="text-[#8b949e]">// TODO: Openings - Opening explorer, repertoire builder</p>
          </div>
        )

      case 'middlegame':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Middlegame</h2>
            <p className="text-[#8b949e]">// TODO: Middlegame - Tactical patterns, strategy lessons</p>
          </div>
        )

      case 'endgame':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Endgame</h2>
            <p className="text-[#8b949e]">// TODO: Endgame - Endgame trainer, tablebase positions</p>
          </div>
        )

      case 'tournaments':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Tournaments</h2>
            <p className="text-[#8b949e]">// TODO: Tournaments - Join/create tournaments, brackets, standings</p>
            <div className="mt-4 bg-[#161b22] rounded-lg p-4 border border-[#30363d] max-w-md">
              <h4 className="text-[#f0c040] text-sm mb-2">Current State:</h4>
              <pre className="text-xs text-[#8b949e]">
                {JSON.stringify(tournamentState, null, 2)}
              </pre>
            </div>
          </div>
        )

      case 'play':
        return (
          <div className="p-8">
            <h2 className="text-2xl font-bold text-[#f5f0e8] mb-4 font-['Playfair_Display']">Play</h2>
            <p className="text-[#8b949e]">// TODO: Play - Play vs Stockfish AI, online matches</p>
            <div className="mt-4 bg-[#161b22] rounded-lg p-4 border border-[#30363d] max-w-md">
              <h4 className="text-[#f0c040] text-sm mb-2">Active Game State:</h4>
              <pre className="text-xs text-[#8b949e]">
                {JSON.stringify(activeGame, null, 2)}
              </pre>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-[#0d1117] flex flex-col">
      {/* Header */}
      <header className="bg-[#161b22] border-b border-[#30363d] px-6 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <Crown className="w-8 h-8 text-[#f0c040]" />
            <h1 className="text-xl font-bold text-[#f5f0e8] font-['Playfair_Display']">
              Chess Academy
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8 border border-[#f0c040]">
                  <AvatarFallback className="bg-[#0d1117] text-[#f0c040]">
                    {currentUser.email?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-[#f5f0e8] hidden sm:inline">
                  {currentUser.email}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-[#8b949e] hover:text-[#f5f0e8] hover:bg-[#30363d]"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => setAuthModalOpen(true)}
                className="bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836] font-semibold"
              >
                <User className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="bg-[#0d1117] border-b border-[#30363d] overflow-x-auto">
        <div className="flex max-w-7xl mx-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
                  isActive
                    ? 'text-[#f0c040] border-[#f0c040] bg-[#161b22]/50'
                    : 'text-[#8b949e] border-transparent hover:text-[#f5f0e8] hover:border-[#30363d]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full">
        {renderTabContent()}
      </main>

      {/* Footer with Store Debug */}
      <footer className="bg-[#161b22] border-t border-[#30363d] px-6 py-4 mt-auto">
        <div className="max-w-7xl mx-auto">
          <details className="text-[#8b949e]">
            <summary className="cursor-pointer text-sm hover:text-[#f5f0e8]">Zustand Store Debug</summary>
            <pre className="mt-2 p-4 bg-[#0d1117] rounded text-xs overflow-auto max-h-48">
{JSON.stringify({
  currentUser: currentUser ? { email: currentUser.email, id: currentUser.id } : null,
  studentProfile: null,
  activeGame,
  puzzleSession,
  trainerSession,
  tournamentState
}, null, 2)}
            </pre>
          </details>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  )
}
