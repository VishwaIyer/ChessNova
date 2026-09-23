import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Pencil, Play, SkipForward, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, Loading, Notice } from '@/components/common/States'
import { PairingsByRound, StandingsTable, StatusBadge } from '@/components/tournament/TournamentViews'
import { TournamentForm } from '@/pages/admin/AdminTournaments'
import { formatLabel, timeControl, toForm } from '@/lib/tournamentFormat'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'
import { getTournament } from '@/lib/tournaments'
import { errorMessage } from '@/lib/api'
import { useSubscription } from '@/lib/realtime'

const RESULTS = [['WHITE_WIN', '1–0'], ['DRAW', '½–½'], ['BLACK_WIN', '0–1']]

/** Run a tournament: start it, watch games, fix results, and start each next round. */
export default function AdminTournamentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, error, loading, reload } = useApi(() => getTournament(id), [id])
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: 'info', text: '' })
  useSubscription(`/topic/tournaments/${id}`, () => reload())

  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const { tournament: t, players, standings, pairings, currentRoundComplete } = data

  async function act(fn, success) {
    setBusy(true)
    setMessage({ kind: 'info', text: '' })
    try {
      await fn()
      if (success) setMessage({ kind: 'success', text: success })
      await reload()
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  const lastRound = t.currentRound >= t.totalRounds
  return (
    <div className="space-y-6">
      <Link to="/admin/tournaments" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Tournaments</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t.name}</h1>
          <p className="text-muted-foreground">{formatLabel(t.format)} · {timeControl(t)} · {t.totalRounds} rounds · {t.rated ? 'rated' : 'unrated'} · {players.length} players</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={t.status} />
          {t.status === 'UPCOMING' && (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="w-4 h-4 mr-1" /> Edit</Button>
              <Button variant="outline" className="text-red-400" disabled={busy}
                onClick={() => window.confirm('Delete this tournament?') && admin.deleteTournament(id).then(() => navigate('/admin/tournaments'))}>
                <Trash2 className="w-4 h-4 mr-1" /> Delete
              </Button>
              <Button disabled={busy || players.length < 2} onClick={() => window.confirm(`Start now? Round 1 games begin immediately with clocks running.`) && act(() => admin.startTournament(id), 'Round 1 started.')}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Play className="w-4 h-4 mr-1" /> Start tournament</>}
              </Button>
            </>
          )}
          {t.status === 'ONGOING' && (
            <Button disabled={busy || !currentRoundComplete} title={currentRoundComplete ? '' : 'Every game in this round must finish first'}
              onClick={() => act(() => admin.nextRound(id), lastRound ? 'Tournament completed.' : `Round ${t.currentRound + 1} started.`)}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><SkipForward className="w-4 h-4 mr-1" /> {lastRound ? 'Finish tournament' : `Start round ${t.currentRound + 1}`}</>}
            </Button>
          )}
        </div>
      </div>
      <Notice kind={message.kind}>{message.text}</Notice>
      {editing && <TournamentForm id={id} initial={toForm(t)} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-lg">{t.status === 'UPCOMING' ? `Registered players (${players.length})` : 'Standings'}</CardTitle></CardHeader>
          <CardContent>
            {t.status === 'UPCOMING' ? (
              <ul className="divide-y divide-border text-sm">
                {players.map((p) => <li key={p.studentId} className="py-1.5 flex justify-between"><span>{p.name}</span><span className="text-muted-foreground">{p.rating}</span></li>)}
                {players.length === 0 && <p className="text-muted-foreground">Nobody has registered yet.</p>}
              </ul>
            ) : <StandingsTable standings={standings} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-lg">Pairings</CardTitle></CardHeader>
          <CardContent>
            <PairingsByRound pairings={pairings} gameLink={(p) => (p.gameId ? `/admin/games/${p.gameId}` : null)}
              renderActions={(p) => (
                p.gameStatus === 'ACTIVE' ? (
                  <span className="flex gap-1">
                    {RESULTS.map(([value, label]) => (
                      <button key={value} type="button" className="text-xs rounded border border-border px-1.5 py-0.5 hover:border-primary" disabled={busy}
                        onClick={() => window.confirm(`Adjudicate board ${p.board} as ${label}? The game ends immediately.`) && act(() => admin.adjudicate(p.gameId, value), 'Game adjudicated.')}>
                        {label}
                      </button>
                    ))}
                  </span>
                ) : p.black && p.result ? (
                  <select aria-label="Correct result" className="text-xs rounded border border-border bg-background" value={p.result}
                    onChange={(e) => window.confirm('Change this result? Ratings are not recalculated.') && act(() => admin.setPairingResult(p.id, e.target.value), 'Result updated.')}>
                    {RESULTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                ) : null
              )} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
