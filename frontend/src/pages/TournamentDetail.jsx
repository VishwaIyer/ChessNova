import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Swords } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, Loading } from '@/components/common/States'
import { PairingsByRound, StandingsTable, StatusBadge } from '@/components/tournament/TournamentViews'
import { formatLabel, timeControl } from '@/lib/tournamentFormat'
import { useApi } from '@/hooks/useApi'
import { getTournament, register, withdraw } from '@/lib/tournaments'
import { errorMessage } from '@/lib/api'
import { useSubscription } from '@/lib/realtime'
import { useAuthStore } from '@/store/authStore'

/** One tournament: register or withdraw, then follow standings and pairings live. */
export default function TournamentDetail() {
  const { id } = useParams()
  const me = useAuthStore((s) => s.user?.student?.id)
  const { data, error, loading, reload } = useApi(() => getTournament(id), [id])
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  // The server announces pairings, results and round starts.
  useSubscription(`/topic/tournaments/${id}`, () => reload())

  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const { tournament: t, standings, pairings, myActiveGameId } = data

  async function toggleRegistration() {
    setBusy(true)
    setActionError('')
    try {
      await (t.registered ? withdraw(id) : register(id))
      await reload()
    } catch (e) {
      setActionError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/tournaments" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> All tournaments</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t.name}</h1>
          <p className="text-muted-foreground">
            {formatLabel(t.format)} · {timeControl(t)} · {t.totalRounds} round{t.totalRounds === 1 ? '' : 's'} · {t.rated ? 'Rated' : 'Unrated'} ·{' '}
            {new Date(t.startsAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </p>
          {t.description && <p className="mt-2 whitespace-pre-wrap">{t.description}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={t.status} />
          {t.status === 'UPCOMING' && (
            <Button onClick={toggleRegistration} disabled={busy} variant={t.registered ? 'outline' : 'default'}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : t.registered ? 'Withdraw' : 'Register'}
            </Button>
          )}
          {actionError && <p className="text-sm text-red-400">{actionError}</p>}
        </div>
      </div>

      {myActiveGameId && (
        <Card className="border-primary">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium"><Swords className="w-5 h-5 text-primary" /> Your game for round {t.currentRound} has started.</span>
            <Link to={`/games/${myActiveGameId}`} className="rounded bg-primary text-primary-foreground px-4 py-2 font-semibold">Play now</Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-lg">Standings</CardTitle></CardHeader>
          <CardContent><StandingsTable standings={standings} highlight={me} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-lg">Pairings</CardTitle></CardHeader>
          <CardContent>
            <PairingsByRound pairings={pairings} highlight={me}
              gameLink={(p) => (p.gameId && (p.white?.studentId === me || p.black?.studentId === me) ? `/games/${p.gameId}` : null)} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
