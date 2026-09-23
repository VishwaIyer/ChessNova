import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, ClipboardList, Flame, MessageSquareQuote, Puzzle, Swords, Trophy, Video } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { ErrorState, Loading } from '@/components/common/States'
import StreakCalendar from '@/components/StreakCalendar'
import { useApi } from '@/hooks/useApi'
import { getDashboard } from '@/lib/dashboard'

const dateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** The student's home screen: everything comes from the server in one request. */
export default function StudentDashboard() {
  const { data, error, loading, reload } = useApi(getDashboard)
  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { profile, assignments, puzzles, nextClass, activeGame, ratingHistory, coachNotes } = data
  const assignmentPct = assignments.totalItems ? Math.round((100 * assignments.completedItems) / assignments.totalItems) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Welcome back, {profile.fullName.split(' ')[0]}</h1>
        <p className="text-muted-foreground">{profile.batchName}</p>
      </div>

      {activeGame && (
        <Card className="border-primary">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2"><Swords className="w-5 h-5 text-primary" />
              Live game: {activeGame.white.name} vs {activeGame.black.name}</span>
            <Link to={`/games/${activeGame.id}`} className="rounded bg-primary text-primary-foreground px-3 py-1.5 text-sm font-semibold">Play now</Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={ClipboardList} label="Assignments done" value={`${assignments.completedItems} / ${assignments.totalItems}`}
          footer={<Progress value={assignmentPct} className="h-2 mt-2" />} />
        <Stat icon={Puzzle} label="Puzzle rating" value={puzzles.rating}
          footer={`${puzzles.solved} solved · ${puzzles.accuracyPct}% accuracy`} />
        <Stat icon={Flame} label="Puzzle streak" value={`${puzzles.streakDays} day${puzzles.streakDays === 1 ? '' : 's'}`}
          footer={`${puzzles.solvedToday} solved today`} />
        <Stat icon={Trophy} label="Club rating" value={profile.clubRating}
          footer={`${profile.wins}W · ${profile.draws}D · ${profile.losses}L`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><ClipboardList className="w-5 h-5" /> To do</CardTitle>
            <Link to="/assignments" className="text-sm text-primary hover:underline">All assignments</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignments.overdueAssignments > 0 && (
              <p className="text-sm text-red-400">{assignments.overdueAssignments} assignment(s) are overdue.</p>
            )}
            {assignments.upcoming.length === 0 ? (
              <p className="text-muted-foreground flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-400" /> You are all caught up.</p>
            ) : (
              assignments.upcoming.map((a) => (
                <Link key={a.id} to="/assignments" className="block rounded-md border border-border p-3 hover:border-primary">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{a.title}</span>
                    {a.overdue ? <Badge variant="destructive">Overdue</Badge>
                      : a.dueAt && <span className="text-xs text-muted-foreground">Due {dateTime(a.dueAt)}</span>}
                  </div>
                  <Progress value={(100 * a.completedCount) / Math.max(1, a.totalCount)} className="h-1.5 mt-2" />
                  <p className="text-xs text-muted-foreground mt-1">{a.completedCount} of {a.totalCount} done</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg flex items-center gap-2"><CalendarDays className="w-5 h-5" /> Next class</CardTitle></CardHeader>
          <CardContent>
            {nextClass ? (
              <div className="space-y-2">
                <p className="font-medium">{nextClass.title}</p>
                <p className="text-sm text-muted-foreground">{dateTime(nextClass.startsAt)} · {nextClass.durationMinutes} min</p>
                <a href={nextClass.meetingLink} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded bg-primary text-primary-foreground px-3 py-1.5 text-sm font-semibold">
                  <Video className="w-4 h-4" /> Join class
                </a>
              </div>
            ) : (
              <p className="text-muted-foreground">No class scheduled yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-lg">Club rating</CardTitle></CardHeader>
          <CardContent>
            {ratingHistory.length < 2 ? (
              <p className="text-muted-foreground">Your rating chart appears after your first rated tournament games.</p>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ratingHistory.map((p) => ({ ...p, day: new Date(p.at).toLocaleDateString() }))}>
                    <XAxis dataKey="day" stroke="#8b949e" fontSize={12} />
                    <YAxis domain={['dataMin - 20', 'dataMax + 20']} stroke="#8b949e" fontSize={12} width={40} />
                    <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d' }} />
                    <Line type="monotone" dataKey="rating" stroke="#f0c040" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-lg">Puzzle calendar</CardTitle></CardHeader>
          <CardContent><StreakCalendar data={puzzles.calendar} /></CardContent>
        </Card>
      </div>

      {coachNotes.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-lg flex items-center gap-2"><MessageSquareQuote className="w-5 h-5" /> Notes from your coach</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {coachNotes.map((n) => (
              <div key={n.id} className="border-l-2 border-primary pl-3">
                <p className="whitespace-pre-wrap">{n.content}</p>
                <p className="text-xs text-muted-foreground mt-1">{n.authorName} · {new Date(n.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, footer }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground flex items-center gap-2"><Icon className="w-4 h-4" /> {label}</p>
        <p className="text-3xl font-bold mt-1">{value}</p>
        {typeof footer === 'string' ? <p className="text-xs text-muted-foreground mt-1">{footer}</p> : footer}
      </CardContent>
    </Card>
  )
}
