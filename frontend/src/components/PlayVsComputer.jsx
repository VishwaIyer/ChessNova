import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chess } from 'chess.js'
import { BarChart3, Clock, Flag, Loader2, Play, RotateCcw, Swords } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { parseUci } from '@/lib/chess/moves'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EngineLocked } from '@/components/common/EngineLock'
import { useActiveLiveGame } from '@/hooks/useActiveLiveGame'
import { LEVELS, useStockfishEngine } from '@/lib/stockfish/useStockfishEngine'
import { useChessStore } from '@/store/useChessStore'

const TIME_CONTROLS = [
  { value: 180, label: 'Blitz 3+0' },
  { value: 300, label: 'Blitz 5+0' },
  { value: 600, label: 'Rapid 10+0' },
  { value: 0, label: 'No clock' },
]

/** Practice games against Stockfish, running in the browser. */
export default function PlayVsComputer() {
  const liveGame = useActiveLiveGame()
  if (liveGame) return <EngineLocked game={liveGame} />
  return <PlayVsComputerBoard />
}

function PlayVsComputerBoard() {
  const navigate = useNavigate()
  const setReviewPgn = useChessStore((s) => s.setReviewPgn)
  const engine = useStockfishEngine()
  const gameRef = useRef(new Chess())
  const [fen, setFen] = useState(gameRef.current.fen())
  const [history, setHistory] = useState([])
  const [lastMove, setLastMove] = useState(null)
  const [level, setLevel] = useState(1600)
  const [timeControl, setTimeControl] = useState(300)
  const [color, setColor] = useState('white')
  const [phase, setPhase] = useState('setup') // setup | playing | over
  const [result, setResult] = useState(null) // { text, detail }
  const [clocks, setClocks] = useState({ white: 300000, black: 300000 })
  const turnStarted = useRef(0)

  const game = gameRef.current
  const turn = game.turn() === 'w' ? 'white' : 'black'

  // Clock: takes time off the side to move every 200 ms while the game is on.
  useEffect(() => {
    if (phase !== 'playing' || timeControl === 0) return undefined
    const id = setInterval(() => {
      const now = Date.now()
      const elapsed = now - turnStarted.current
      turnStarted.current = now
      setClocks((c) => ({ ...c, [turn]: Math.max(0, c[turn] - elapsed) }))
    }, 200)
    return () => clearInterval(id)
  }, [phase, turn, timeControl])

  // Flag fall.
  useEffect(() => {
    if (phase === 'playing' && timeControl > 0 && clocks[turn] <= 0) {
      endGame(turn === color ? 'You lost on time' : 'You won on time', '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clocks, phase, turn, timeControl, color])

  function sync(move) {
    setFen(game.fen())
    setHistory(game.history())
    setLastMove(move ? [move.from, move.to] : null)
    turnStarted.current = Date.now()
  }

  function endGame(text, detail) {
    setPhase('over')
    setResult({ text, detail })
    engine.stop()
  }

  function checkGameOver() {
    if (!game.isGameOver()) return false
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'black' : 'white'
      endGame(winner === color ? 'You won!' : 'You lost', 'by checkmate')
    } else if (game.isStalemate()) endGame('Draw', 'by stalemate')
    else if (game.isThreefoldRepetition()) endGame('Draw', 'by repetition')
    else if (game.isInsufficientMaterial()) endGame('Draw', 'insufficient material')
    else endGame('Draw', 'by the 50-move rule')
    return true
  }

  async function engineReply() {
    const uci = await engine.getMove(game.fen())
    if (!uci || game.isGameOver()) return
    const move = game.move(parseUci(uci))
    sync(move)
    checkGameOver()
  }

  function start() {
    game.reset()
    engine.newGame()
    engine.setLevel(level)
    setClocks({ white: timeControl * 1000, black: timeControl * 1000 })
    setResult(null)
    setPhase('playing')
    sync(null)
    if (color === 'black') engineReply()
  }

  function handleMove({ from, to, promotion }) {
    if (phase !== 'playing' || turn !== color || engine.thinking) return false
    let move
    try {
      move = game.move({ from, to, promotion })
    } catch {
      return false
    }
    sync(move)
    if (!checkGameOver()) engineReply()
    return true
  }

  function review() {
    setReviewPgn(game.pgn())
    navigate('/review')
  }

  const format = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  }
  const opponent = color === 'white' ? 'black' : 'white'
  const clockClass = (side) =>
    `px-4 py-2 rounded font-mono text-lg ${phase === 'playing' && turn === side ? 'bg-primary text-primary-foreground' : 'bg-card'}`

  return (
    <div className="grid gap-6 xl:grid-cols-[18rem_minmax(0,1fr)] 2xl:grid-cols-[18rem_minmax(0,560px)_16rem] items-start">
      <Card>
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Swords className="w-5 h-5 text-primary" /> Game settings</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <label className="block text-sm">
            <span className="text-muted-foreground">Engine strength</span>
            <select value={level} disabled={phase === 'playing'} onChange={(e) => setLevel(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2">
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-muted-foreground">Time control</span>
            <select value={timeControl} disabled={phase === 'playing'} onChange={(e) => setTimeControl(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2">
              {TIME_CONTROLS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <div className="text-sm">
            <span className="text-muted-foreground">Play as</span>
            <div className="mt-1 flex gap-2">
              {['white', 'black'].map((c) => (
                <Button key={c} type="button" variant={color === c ? 'default' : 'outline'} disabled={phase === 'playing'}
                  onClick={() => setColor(c)} className="flex-1 capitalize">{c}</Button>
              ))}
            </div>
          </div>
          {phase === 'playing' ? (
            <Button variant="outline" className="w-full border-red-500 text-red-400"
              onClick={() => endGame('You resigned', '')}><Flag className="w-4 h-4 mr-2" /> Resign</Button>
          ) : (
            <Button onClick={start} disabled={!engine.ready} className="w-full font-semibold">
              {engine.ready ? <><Play className="w-4 h-4 mr-2" />{phase === 'over' ? 'New game' : 'Start game'}</>
                : <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading engine…</>}
            </Button>
          )}
          {engine.error && <p className="text-sm text-red-400">{engine.error}</p>}
        </CardContent>
      </Card>

      <div className="space-y-2 w-full max-w-[560px] mx-auto">
        {timeControl > 0 && <div className={clockClass(opponent)}><Clock className="w-4 h-4 inline mr-2" />{format(clocks[opponent])}</div>}
        {result && (
          <div className="px-4 py-3 rounded-lg bg-card border border-primary flex items-center justify-between gap-3" role="status">
            <div><p className="font-bold">{result.text}</p><p className="text-sm text-muted-foreground">{result.detail}</p></div>
            <Button size="sm" onClick={review}><BarChart3 className="w-4 h-4 mr-1" /> Review</Button>
          </div>
        )}
        {engine.thinking && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Engine thinking…</p>}
        <ChessBoard id="play-board" fen={fen} orientation={color} movable={phase === 'playing' ? color : null}
          onMove={handleMove} lastMove={lastMove} />
        {timeControl > 0 && <div className={clockClass(color)}><Clock className="w-4 h-4 inline mr-2" />{format(clocks[color])}</div>}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Moves</CardTitle>
          {phase !== 'setup' && <Button size="sm" variant="ghost" onClick={() => { setPhase('setup'); game.reset(); sync(null); setResult(null) }}><RotateCcw className="w-4 h-4" /></Button>}
        </CardHeader>
        <CardContent>
          {history.length === 0 ? <p className="text-sm text-muted-foreground">No moves yet.</p> : (
            <ol className="grid grid-cols-[2rem_1fr_1fr] gap-x-2 gap-y-1 text-sm font-mono max-h-96 overflow-y-auto">
              {history.reduce((rows, san, i) => (i % 2 === 0 ? [...rows, [san]] : [...rows.slice(0, -1), [...rows[rows.length - 1], san]]), [])
                .map((pair, i) => (
                  <li key={i} className="contents">
                    <span className="text-muted-foreground">{i + 1}.</span><span>{pair[0]}</span><span>{pair[1] || ''}</span>
                  </li>
                ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
