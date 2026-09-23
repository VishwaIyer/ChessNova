import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { BarChart3, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Link2, Loader2, Upload } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { EngineLocked } from '@/components/common/EngineLock'
import { useActiveLiveGame } from '@/hooks/useActiveLiveGame'
import { useStockfishAnalysis } from '@/lib/stockfish/useStockfishAnalysis'
import { evalBarPercent, formatScore, scoreValue } from '@/lib/stockfish/uci'
import { findECO } from '@/lib/chess/ecoData'
import { getRecentGames } from '@/lib/dashboard'
import { getGame } from '@/lib/tournaments'
import { useChessStore } from '@/store/useChessStore'
import { classifyLoss, movePgn } from '@/lib/chess/review'

/** Step through a game with an engine: evaluation bar, best lines and a verdict on every move. */
export default function GameReview() {
  const liveGame = useActiveLiveGame()
  if (liveGame) return <EngineLocked game={liveGame} />
  return <Review />
}

/** Reads a PGN into { game } or { error }. */
function parseGame(pgn) {
  const chess = new Chess()
  try {
    chess.loadPgn(pgn)
  } catch (e) {
    return { error: `That PGN could not be read: ${e.message}` }
  }
  const moves = chess.history({ verbose: true })
  if (!moves.length) return { error: 'No moves found.' }
  const eco = findECO(moves.map((m) => m.from + m.to))
  return {
    game: {
      moves,
      positions: [moves[0].before, ...moves.map((m) => m.after)],
      headers: chess.getHeaders(),
      opening: eco ? `${eco.eco} ${eco.name}` : null,
    },
  }
}

function Review() {
  const { reviewPgn, setReviewPgn } = useChessStore()
  const engine = useStockfishAnalysis()
  // A game handed over from "Play vs Computer" opens straight away.
  const [game, setGame] = useState(() => (reviewPgn ? parseGame(reviewPgn).game ?? null : null))
  const [index, setIndex] = useState(-1) // -1 = starting position
  const [evals, setEvals] = useState({}) // position index -> { lines, bestMove }
  const [fullRun, setFullRun] = useState(null) // { done, total }
  const [error, setError] = useState('')
  const runToken = useRef(0)

  useEffect(() => {
    if (reviewPgn) setReviewPgn(null)
  }, [reviewPgn, setReviewPgn])

  const load = useCallback((pgn) => {
    const parsed = parseGame(pgn)
    if (parsed.error) {
      setError(parsed.error)
      return
    }
    runToken.current++
    setGame(parsed.game)
    setIndex(-1)
    setEvals({})
    setFullRun(null)
    setError('')
  }, [])

  const evaluate = useCallback(
    async (fen, depth) => {
      const chess = new Chess(fen)
      if (chess.isCheckmate()) return { lines: [{ rank: 1, cp: chess.turn() === 'w' ? -100000 : 100000, mate: null, pv: [] }], bestMove: null }
      if (chess.isGameOver()) return { lines: [{ rank: 1, cp: 0, mate: null, pv: [] }], bestMove: null }
      return engine.analyze(fen, { depth, lines: 3 })
    },
    [engine]
  )

  // Analyse the position on screen (unless a full-game run is going).
  useEffect(() => {
    if (!game || !engine.ready || fullRun || evals[index + 1]) return
    const pos = index + 1
    evaluate(game.positions[pos], 16).then((result) => {
      if (result) setEvals((e) => ({ ...e, [pos]: result }))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, index, engine.ready, fullRun])

  async function analyzeWholeGame() {
    const token = ++runToken.current
    setFullRun({ done: 0, total: game.positions.length })
    const results = { ...evals }
    for (let i = 0; i < game.positions.length; i++) {
      if (runToken.current !== token) return
      if (!results[i]) {
        const r = await evaluate(game.positions[i], 12)
        if (!r) return
        results[i] = r
        setEvals((e) => ({ ...e, [i]: r }))
      }
      setFullRun({ done: i + 1, total: game.positions.length })
    }
    setFullRun(null)
  }

  const verdicts = useMemo(() => {
    if (!game) return []
    return game.moves.map((move, i) => {
      const before = evals[i]
      const after = evals[i + 1]
      if (!before?.lines?.length || !after?.lines?.length) return null
      const best = scoreValue(before.lines[0])
      const now = scoreValue(after.lines[0])
      const played = move.from + move.to + (move.promotion || '')
      const loss = played === before.bestMove ? 0 : Math.max(0, move.color === 'w' ? best - now : now - best)
      return { loss: Math.min(loss, 1000), ...classifyLoss(loss) }
    })
  }, [game, evals])

  const accuracy = useMemo(() => {
    const sides = { w: [], b: [] }
    verdicts.forEach((v, i) => v && sides[game.moves[i].color].push(v.loss))
    const summary = (losses) =>
      losses.length === 0 ? null : {
        accuracy: Math.round((100 * losses.filter((l) => l <= 50).length) / losses.length),
        acpl: Math.round(losses.reduce((a, b) => a + b, 0) / losses.length),
      }
    return { white: summary(sides.w), black: summary(sides.b) }
  }, [verdicts, game])

  // Arrow keys move through the game.
  useEffect(() => {
    if (!game) return undefined
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(-1, i - 1))
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(game.moves.length - 1, i + 1))
      if (e.key === 'ArrowUp') setIndex(-1)
      if (e.key === 'ArrowDown') setIndex(game.moves.length - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [game])

  if (!game) return <ImportPanel onLoad={load} error={error} setError={setError} />

  const current = evals[index + 1]
  const top = current?.lines?.[0]
  const lastMove = index >= 0 ? [game.moves[index].from, game.moves[index].to] : null
  const bestArrow = current?.bestMove ? [{ from: current.bestMove.slice(0, 2), to: current.bestMove.slice(2, 4), color: 'rgba(0,120,255,0.7)' }] : []

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,600px)_1fr] items-start">
      <div className="space-y-3">
        <div className="flex items-stretch gap-2">
          <div className="w-4 rounded overflow-hidden bg-neutral-800 flex flex-col-reverse" title={`Evaluation ${formatScore(top)}`}>
            <div className="bg-neutral-100 transition-all" style={{ height: `${evalBarPercent(top)}%` }} />
          </div>
          <div className="flex-1"><ChessBoard id="review-board" fen={game.positions[index + 1]} lastMove={lastMove} arrows={bestArrow} /></div>
        </div>
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="icon" aria-label="Start" onClick={() => setIndex(-1)}><ChevronsLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" aria-label="Previous move" onClick={() => setIndex((i) => Math.max(-1, i - 1))}><ChevronLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" aria-label="Next move" onClick={() => setIndex((i) => Math.min(game.moves.length - 1, i + 1))}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" aria-label="End" onClick={() => setIndex(game.moves.length - 1)}><ChevronsRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg">{game.headers.White || 'White'} vs {game.headers.Black || 'Black'}</CardTitle>
              {game.opening && <p className="text-sm text-muted-foreground">{game.opening}</p>}
            </div>
            <Button variant="outline" size="sm" onClick={() => setGame(null)}>Load another</Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={analyzeWholeGame} disabled={!engine.ready || Boolean(fullRun)}>
                {fullRun ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {fullRun.done}/{fullRun.total}</> : <><BarChart3 className="w-4 h-4 mr-2" /> Analyse whole game</>}
              </Button>
              {accuracy.white && <span className="text-sm">White: <strong>{accuracy.white.accuracy}%</strong> accurate · avg loss {accuracy.white.acpl}</span>}
              {accuracy.black && <span className="text-sm">Black: <strong>{accuracy.black.accuracy}%</strong> accurate · avg loss {accuracy.black.acpl}</span>}
            </div>
            {!engine.ready && <p className="text-sm text-muted-foreground">Loading engine…</p>}
            {current?.lines?.length > 0 && (
              <div className="rounded border border-border p-3 text-sm space-y-1">
                <p className="text-muted-foreground">Engine (best lines)</p>
                {current.lines.map((l) => (
                  <p key={l.rank} className="font-mono"><strong className="mr-2">{formatScore(l)}</strong>{movePgn(game.positions[index + 1], l.pv.slice(0, 6))}</p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-lg">Moves</CardTitle></CardHeader>
          <CardContent>
            <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-1 text-sm max-h-[420px] overflow-y-auto">
              {Array.from({ length: Math.ceil(game.moves.length / 2) }, (_, row) => (
                <li key={row} className="contents">
                  <span className="text-muted-foreground py-1">{row + 1}.</span>
                  {[2 * row, 2 * row + 1].map((i) => i < game.moves.length ? (
                    <button key={i} type="button" onClick={() => setIndex(i)}
                      className={`text-left px-2 py-1 rounded ${i === index ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}>
                      {game.moves[i].san}
                      {verdicts[i] && <span className={`ml-1 ${verdicts[i].color}`}>{verdicts[i].symbol}</span>}
                    </button>
                  ) : <span key={i} />)}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ImportPanel({ onLoad, error, setError }) {
  const [pgn, setPgn] = useState('')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [myGames, setMyGames] = useState(null)

  useEffect(() => {
    getRecentGames(20).then(setMyGames).catch(() => setMyGames([]))
  }, [])

  async function fromLichess() {
    const id = /lichess\.org\/([A-Za-z0-9]{8})/.exec(url)?.[1] || (/^[A-Za-z0-9]{8}$/.test(url.trim()) ? url.trim() : null)
    if (!id) return setError('Paste a Lichess game link, e.g. https://lichess.org/abcd1234')
    setBusy(true)
    try {
      const response = await fetch(`https://lichess.org/game/export/${id}?evals=false&clocks=false`, { headers: { Accept: 'application/x-chess-pgn' } })
      if (!response.ok) throw new Error(`Lichess answered ${response.status}`)
      onLoad(await response.text())
    } catch (e) {
      setError(`Could not import from Lichess: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function fromMyGame(summary) {
    setBusy(true)
    try {
      const state = await getGame(summary.id)
      const chess = new Chess()
      state.moves.forEach((uci) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }))
      chess.setHeader('White', state.white.name)
      chess.setHeader('Black', state.black.name)
      if (state.tournamentName) chess.setHeader('Event', state.tournamentName)
      onLoad(chess.pgn())
    } catch {
      setError('Could not open that game.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 max-w-5xl mx-auto">
      <Card>
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Upload className="w-5 h-5" /> Paste a game</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Textarea value={pgn} onChange={(e) => setPgn(e.target.value)} className="min-h-48 font-mono text-sm"
            placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 …" />
          <Button onClick={() => onLoad(pgn)} disabled={!pgn.trim()}>Load game</Button>
          <div className="pt-2 border-t border-border space-y-2">
            <p className="text-sm flex items-center gap-2"><Link2 className="w-4 h-4" /> Or import from Lichess</p>
            <div className="flex gap-2">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://lichess.org/abcd1234" />
              <Button variant="outline" onClick={fromLichess} disabled={busy || !url.trim()}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Import'}</Button>
            </div>
          </div>
          {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-lg">My tournament games</CardTitle></CardHeader>
        <CardContent>
          {myGames === null ? <p className="text-sm text-muted-foreground">Loading…</p>
            : myGames.length === 0 ? <p className="text-sm text-muted-foreground">Your finished tournament games will appear here.</p>
            : (
              <ul className="space-y-2">
                {myGames.map((g) => (
                  <li key={g.id}>
                    <button type="button" onClick={() => fromMyGame(g)} disabled={busy}
                      className="w-full text-left rounded border border-border p-2 hover:border-primary">
                      <span className="text-sm font-medium">{g.white.name} vs {g.black.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {g.tournamentName} · round {g.round} · {g.result?.replace('_', ' ').toLowerCase()} · {g.moveCount} moves
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </CardContent>
      </Card>
    </div>
  )
}
