import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuthStore, isAdmin } from '@/store/authStore'
import { refreshMe } from '@/lib/auth'
import { Loading } from '@/components/common/States'
import LoginPage from '@/pages/LoginPage'
import ChangePasswordPage from '@/pages/ChangePasswordPage'
import StudentShell from '@/components/layout/StudentShell'
import AdminShell from '@/components/layout/AdminShell'

// Screens are loaded on demand so the first page opens quickly.
const StudentDashboard = lazy(() => import('@/components/StudentDashboard'))
const PlayVsComputer = lazy(() => import('@/components/PlayVsComputer'))
const PuzzleTrainer = lazy(() => import('@/components/PuzzleTrainer'))
const OpeningTrainer = lazy(() => import('@/components/OpeningTrainer'))
const MiddlegameTrainer = lazy(() => import('@/components/MiddlegameTrainer'))
const EndgameTrainer = lazy(() => import('@/components/EndgameTrainer'))
const ClassHub = lazy(() => import('@/components/ClassHub'))
const Assignments = lazy(() => import('@/pages/Assignments'))
const Tournaments = lazy(() => import('@/components/Tournaments'))
const TournamentDetail = lazy(() => import('@/pages/TournamentDetail'))
const LiveGame = lazy(() => import('@/pages/LiveGame'))
const GameReview = lazy(() => import('@/components/GameReview'))
const About = lazy(() => import('@/pages/About'))

const AdminStudents = lazy(() => import('@/pages/admin/AdminStudents'))
const AdminClasses = lazy(() => import('@/pages/admin/AdminClasses'))
const AdminAssignments = lazy(() => import('@/pages/admin/AdminAssignments'))
const AdminPuzzles = lazy(() => import('@/pages/admin/AdminPuzzles'))
const AdminTournaments = lazy(() => import('@/pages/admin/AdminTournaments'))
const AdminTournamentDetail = lazy(() => import('@/pages/admin/AdminTournamentDetail'))
const AdminGames = lazy(() => import('@/pages/admin/AdminGames'))
const AdminGameReview = lazy(() => import('@/pages/admin/AdminGameReview'))
const AdminChat = lazy(() => import('@/pages/admin/AdminChat'))
const AdminStaff = lazy(() => import('@/pages/admin/AdminStaff'))

/** Only lets signed-in users with the right role through; first-time users must change their password. */
function RequireAuth({ role, children }) {
  const { token, user } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  if (!user) return <Loading />
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />
  if (role === 'ADMIN' && !isAdmin(user)) return <Navigate to="/" replace />
  if (role === 'STUDENT' && isAdmin(user)) return <Navigate to="/admin" replace />
  return children
}

function RequireToken({ children }) {
  const token = useAuthStore((s) => s.token)
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  const token = useAuthStore((s) => s.token)

  // Refresh the account from the server on start-up (and sign out if the token has expired).
  useEffect(() => {
    if (token) refreshMe().catch(() => {})
  }, [token])

  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/change-password" element={<RequireToken><ChangePasswordPage /></RequireToken>} />

          <Route path="/admin" element={<RequireAuth role="ADMIN"><AdminShell /></RequireAuth>}>
            <Route index element={<Navigate to="students" replace />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="classes" element={<AdminClasses />} />
            <Route path="assignments" element={<AdminAssignments />} />
            <Route path="puzzles" element={<AdminPuzzles />} />
            <Route path="tournaments" element={<AdminTournaments />} />
            <Route path="tournaments/:id" element={<AdminTournamentDetail />} />
            <Route path="games" element={<AdminGames />} />
            <Route path="games/:id" element={<AdminGameReview />} />
            <Route path="chat" element={<AdminChat />} />
            <Route path="staff" element={<AdminStaff />} />
          </Route>

          <Route path="/" element={<RequireAuth role="STUDENT"><StudentShell /></RequireAuth>}>
            <Route index element={<StudentDashboard />} />
            <Route path="assignments" element={<Assignments />} />
            <Route path="play" element={<PlayVsComputer />} />
            <Route path="puzzles" element={<PuzzleTrainer />} />
            <Route path="openings" element={<OpeningTrainer />} />
            <Route path="middlegame" element={<MiddlegameTrainer />} />
            <Route path="endgame" element={<EndgameTrainer />} />
            <Route path="classes" element={<ClassHub />} />
            <Route path="tournaments" element={<Tournaments />} />
            <Route path="tournaments/:id" element={<TournamentDetail />} />
            <Route path="games/:id" element={<LiveGame />} />
            <Route path="review" element={<GameReview />} />
            <Route path="about" element={<About />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
