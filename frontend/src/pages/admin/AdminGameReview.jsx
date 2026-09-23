import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { ArrowLeft, Cpu, Loader2 } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChessBoard from '@/components/board/ChessBoard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { ErrorState, Loading, Notice } from '@/components/common/States'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'
import { errorMessage } from '@/lib/api'
import { useStockfishAnalysis } from '@/lib/stockfish/useStockfishAnalysis'
import { scoreValue } from '@/lib/stockfish/uci'
import { TERMINATION_TEXT } from '@/lib/chess/clock'

const SKIP_OPENING_PLIES = 10 // well-known opening moves match the engine for everyone

/** Fair-play review of one game: timings, tab-leaving, and an engine comparison run in this browser. */
export default function AdminGameReview() {
  const { id } = useParams()
  const report = useApi(() => admin.fairPlayReport(id), [id])
  const engine = useStockfishAnalysis()
  const [ply, setPly] = useState(null)
  const [stats, setStats] = useState(null) // { white: {...}, black: {...} }
  const [progress, setProgress] = useState(null)

  const positions = useMemo(() => {
    if (!report.data) return []
    const chess = new Chess(report.data.game.initialFen)
    const list = [chess.fen()]
    for (const uci of report.data.game.moves) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      list.push(chess.fen())
    }
    return list
  }, [report.data])

  if (report.loading && !report.data) return <Loading />
  if (report.error) return <ErrorState message={report.error} onRetry={report.reload} />
  const { game, moves, white, black, events } = report.data

  async function evaluate(fen) {
    const chess = new Chess(fen)
    if (chess.isCheckmate()) return { best: null, score: chess.turn() === 'w' ? -100000 : 100000 }
    if (chess.isGameOver()) return { best: null, score: 0 }
    const r = await engine.analyze(fen, { depth: 12, lines: 1 })
    return r ? { best: r.bestMove, score: scoreValue(r.lines[0]) } : null
  }

  async function runComparison() {
    const evals = []
    for (let i = 0; i < positions.length; i++) {
      setProgress(`${i + 1}/${positions.length}`)
      const e = await evaluate(positions[i])
      if (!e) return setProgress(null)
      evals.push(e)
    }
    const tally = { white: { matches: 0, moves: 0, loss: 0 }, black: { matches: 0, moves: 0, loss: 0 } }
    game.moves.forEach((uci, i) => {
      if (i < SKIP_OPENING_PLIES) return
      const side = i % 2 === 0 ? 'white' : 'black'
      const before = evals[i]
      const after = evals[i + 1]
      const loss = uci === before.best ? 0 : Math.max(0, side === 'white' ? before.score - after.score : after.score - before.score)
      tally[side].moves++
      tally[side].matches += uci === before.best ? 1 : 0
      tally[side].loss += Math.min(loss, 1000)
    })
    const summarize = (t) => t.moves === 0 ? null : {
      engineMatchPct: Math.round((1000 * t.matches) / t.moves) / 10,
      avgCentipawnLoss: Math.round(t.loss / t.moves),
      analyzedMoves: t.moves,
    }
    setStats({ white: summarize(tally.white), black: summarize(tally.black) })
    setProgress(null)
  }

  const timeline = moves.map((m) => ({ move: Math.ceil(m.ply / 2), side: m.ply % 2 === 1 ? 'white' : 'black', seconds: Math.round(m.timeSpentMs / 100) / 10 }))

  return (
    <div className="space-y-6">
      <Link to="/admin/games" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Games</Link>
      <div>
        <h1 className="text-2xl font-bold">{game.white.name} vs {game.black.name}</h1>
        <p className="text-muted-foreground">
          {game.tournamentName}{game.round ? ` · round ${game.round}` : ''} · {game.status === 'FINISHED' ? `${game.result?.replace('_', ' ').toLowerCase()} ${TERMINATION_TEXT[game.termination] ?? ''}` : 'in progress'}
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,480px)_1fr] items-start">
        <div className="space-y-2">
          <ChessBoard id="fairplay-board" fen={positions[ply ?? positions.length - 1] || game.fen} />
          <input type="range" min={0} max={Math.max(0, positions.length - 1)} value={ply ?? positions.length - 1}
            onChange={(e) => setPly(Number(e.target.value))} className="w-full" aria-label="Move" />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Engine comparison</CardTitle>
              <Button onClick={runComparison} disabled={!engine.ready || Boolean(progress) || game.moves.length <= SKIP_OPENING_PLIES}>
                {progress ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{progress}</> : <><Cpu className="w-4 h-4 mr-2" /> Run</>}
              </Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Compares each move after move {SKIP_OPENING_PLIES / 2} with Stockfish's first choice (depth 12). Very high match
              rates with very low average loss across several games are a reason to look closer — strong players also match often.
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <PlayerPanel gameId={id} player={white} stats={stats?.white} onSaved={report.reload} />
            <PlayerPanel gameId={id} player={black} stats={stats?.black} onSaved={report.reload} />
          </div>
          <Card>
            <CardHeader><CardTitle className="text-lg">Time per move (seconds)</CardTitle></CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeline}>
                  <XAxis dataKey="move" stroke="#8b949e" fontSize={11} />
                  <YAxis stroke="#8b949e" fontSize={11} width={36} />
                  <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d' }} formatter={(v, _n, p) => [`${v}s`, p.payload.side]} />
                  <Bar dataKey="seconds" fill="#f0c040" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          {events.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Browser events</CardTitle></CardHeader>
              <CardContent>
                <ul className="text-sm space-y-1">
                  {events.map((e, i) => (
                    <li key={i}>
                      {new Date(e.at).toLocaleTimeString()} · {e.studentId === white.studentId ? white.name : black.name} ·{' '}
                      {e.type === 'FOCUS_LOST' ? `left the game tab for ${Math.round((e.durationMs || 0) / 1000)} s` : 'opened the game in a second tab'}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function PlayerPanel({ gameId, player, stats, onSaved }) {
  const existing = player.review
  const [flagged, setFlagged] = useState(existing?.flagged ?? false)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [message, setMessage] = useState({ kind: 'info', text: '' })
  const shown = stats || existing

  async function save() {
    try {
      await admin.saveReview(gameId, {
        studentId: player.studentId,
        engineMatchPct: shown?.engineMatchPct ?? null,
        avgCentipawnLoss: shown?.avgCentipawnLoss ?? null,
        analyzedMoves: shown?.analyzedMoves ?? null,
        flagged,
        notes: notes || null,
      })
      setMessage({ kind: 'success', text: 'Review saved.' })
      onSaved()
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{player.name}</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>Left the tab {player.focusLostCount}× ({Math.round(player.focusLostTotalMs / 1000)} s){player.secondTabCount ? ` · second tab ${player.secondTabCount}×` : ''}</p>
        <p>Avg. time per move {Math.round(player.avgMoveTimeMs / 100) / 10} s (spread ±{Math.round(player.moveTimeStdDevMs / 100) / 10} s)</p>
        {shown?.engineMatchPct != null && <p>Engine match <strong>{shown.engineMatchPct}%</strong> · avg. loss {shown.avgCentipawnLoss} over {shown.analyzedMoves} moves</p>}
        {existing && <p className="text-xs text-muted-foreground">Reviewed by {existing.reviewedBy} on {new Date(existing.createdAt).toLocaleDateString()}</p>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)} /> Flag for fair-play follow-up</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for the arbiter team" />
        <Button size="sm" onClick={save}>Save review</Button>
        <Notice kind={message.kind}>{message.text}</Notice>
      </CardContent>
    </Card>
  )
}
