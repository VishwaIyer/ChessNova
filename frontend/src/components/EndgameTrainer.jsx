import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { ArrowLeft, Castle, Columns, Crown, Loader2, Play, RotateCcw, Square, Star, Target, Triangle, Trophy, Youtube } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { parseUci } from '@/lib/chess/moves'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Loading } from '@/components/common/States'
import { EngineLocked } from '@/components/common/EngineLock'
import { useActiveLiveGame } from '@/hooks/useActiveLiveGame'
import { ENDGAME_CATEGORIES, getAllCategories } from '@/lib/chess/endgameData'
import { useStockfishEngine } from '@/lib/stockfish/useStockfishEngine'
import { useTrainingProgress } from '@/hooks/useTrainingProgress'
import { completeAssignmentItem } from '@/lib/dashboard'

const ICONS = { kpVsK: Crown, krVsK: Castle, kqVsK: Star, kbnVsK: Target, rookEndgames: Columns, pawnEndgames: Square, bishopEndgames: Triangle }
const OBJECTIVE = { win: 'Win', draw: 'Hold the draw', defend: 'Defend' }

function findPosition(id) {
  for (const category of Object.values(ENDGAME_CATEGORIES)) {
    const position = category.positions.find((p) => p.id === id)
    if (position) return { categoryId: category.id, position }
  }
  return null
}

/** Play out key endgame positions against Stockfish until you reach the goal (win, draw or defend). */
export default function EndgameTrainer() {
  const liveGame = useActiveLiveGame()
  if (liveGame) return <EngineLocked game={liveGame} />
  return <EndgamePractice />
}

function EndgamePractice() {
  const [params] = useSearchParams()
  const { progress, update, loaded, saveError } = useTrainingProgress('ENDGAME')
  const engine = useStockfishEngine()
  const [categoryId, setCategoryId] = useState(null)
  const [position, setPosition] = useState(null)
  const [fen, setFen] = useState(null)
  const [lastMove, setLastMove] = useState(null)
  const [playerColor, setPlayerColor] = useState('white')
  const [moves, setMoves] = useState(0)
  const [phase, setPhase] = useState('choose') // choose | playing | done
  const [outcome, setOutcome] = useState(null) // { success, text, score }
  const [showVideo, setShowVideo] = useState(false)
  const [assignmentItem, setAssignmentItem] = useState(null)
  const opened = useRef(false)

  // Opened from an assignment: /endgame?position=kpk-001&item=<assignment item id>
  useEffect(() => {
    if (opened.current || !engine.ready) return
    const found = params.get('position') && findPosition(params.get('position'))
    if (found) {
      opened.current = true
      // One-time start from an assignment link once the engine is ready; not a render loop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCategoryId(found.categoryId)
      setAssignmentItem(params.get('item'))
      begin(found.position)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, engine.ready])

  function begin(p) {
    const chess = new Chess(p.fen)
    const toMove = chess.turn() === 'w' ? 'white' : 'black'
    // Winning tasks: you play the side to move. Draw/defend tasks: you defend against the side to move.
    const me = p.objective === 'win' ? toMove : toMove === 'white' ? 'black' : 'white'
    engine.newGame()
    engine.setLevel(2200)
    setPosition(p)
    setFen(p.fen)
    setLastMove(null)
    setPlayerColor(me)
    setMoves(0)
    setOutcome(null)
    setPhase('playing')
    if (toMove !== me) reply(chess, 0, p, me)
  }

  function judge(chess, p, me, moveCount) {
    if (!chess.isGameOver() && moveCount < 100) return false
    let success
    let text
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'black' : 'white'
      success = p.objective === 'win' ? winner === me : false
      text = winner === me ? 'Checkmate — you won!' : 'You were checkmated.'
    } else {
      success = p.objective !== 'win'
      text = chess.isStalemate() ? 'Stalemate — draw.' : moveCount >= 100 ? 'Draw — move limit reached.' : 'Draw.'
    }
    const optimal = p.optimalMoves || 20
    const score = success ? Math.max(0, 100 - Math.abs(Math.ceil(moveCount / 2) - optimal) * 5) : 0
    setOutcome({ success, text, score })
    setPhase('done')
    const catId = findPosition(p.id)?.categoryId
    update((prev) => {
      const c = prev[catId] || { solved: [], attempts: 0, bestScores: {} }
      return {
        ...prev,
        [catId]: {
          attempts: c.attempts + 1,
          solved: success && !c.solved.includes(p.id) ? [...c.solved, p.id] : c.solved,
          bestScores: { ...c.bestScores, [p.id]: Math.max(score, c.bestScores?.[p.id] ?? 0) },
        },
      }
    })
    if (success && assignmentItem) {
      completeAssignmentItem(assignmentItem).catch(() => {})
      setAssignmentItem(null)
    }
    return true
  }

  async function reply(chess, moveCount, p = position, me = playerColor) {
    const uci = await engine.getMove(chess.fen())
    if (!uci) return
    const m = chess.move(parseUci(uci))
    setFen(chess.fen())
    setLastMove([m.from, m.to])
    setMoves(moveCount + 1)
    judge(chess, p, me, moveCount + 1)
  }

  function handleMove({ from, to, promotion }) {
    if (phase !== 'playing' || engine.thinking) return false
    const chess = new Chess(fen)
    let m
    try {
      m = chess.move({ from, to, promotion })
    } catch {
      return false
    }
    setFen(chess.fen())
    setLastMove([m.from, m.to])
    setMoves(moves + 1)
    if (!judge(chess, position, playerColor, moves + 1)) reply(chess, moves + 1)
    return true
  }

  if (!loaded) return <Loading />
  const category = categoryId ? ENDGAME_CATEGORIES[categoryId] : null

  return (
    <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)] items-start">
      <Card>
        <CardHeader><CardTitle className="text-lg">Endgame categories</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {getAllCategories().map((c) => {
            const Icon = ICONS[c.id] || Target
            const solved = progress[c.id]?.solved?.length || 0
            return (
              <button key={c.id} type="button" onClick={() => { setCategoryId(c.id); setPhase('choose'); setPosition(null) }}
                className={`w-full text-left p-3 rounded border ${categoryId === c.id ? 'border-primary bg-primary/10' : 'border-transparent bg-background hover:bg-secondary'}`}>
                <span className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-sm"><Icon className="w-4 h-4" />{c.name}</span>
                  <Badge variant="outline">{solved}/{c.positions.length}</Badge>
                </span>
                <Progress value={(100 * solved) / c.positions.length} className="h-1 mt-2" />
              </button>
            )
          })}
          {saveError && <p className="text-sm text-red-400">{saveError}</p>}
        </CardContent>
      </Card>

      {!category ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <Crown className="w-12 h-12 mx-auto mb-3 opacity-50" />Choose a category to see its positions.
        </CardContent></Card>
      ) : phase === 'choose' ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">{category.name}</CardTitle>
            {category.videoUrl && (
              <Button variant="outline" size="sm" onClick={() => setShowVideo((v) => !v)}>
                <Youtube className="w-4 h-4 mr-1 text-red-500" />{showVideo ? 'Hide' : 'Watch'} lesson
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {showVideo && category.videoUrl && (
              <div className="aspect-video"><iframe src={category.videoUrl} title="Lesson" className="w-full h-full rounded" allowFullScreen /></div>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              {category.positions.map((p) => (
                <button key={p.id} type="button" onClick={() => begin(p)} disabled={!engine.ready}
                  className="text-left p-3 rounded border border-border hover:border-primary disabled:opacity-50">
                  <span className="flex items-center justify-between">
                    <Badge variant={p.objective === 'win' ? 'default' : 'secondary'}>{OBJECTIVE[p.objective] || p.objective}</Badge>
                    {progress[categoryId]?.solved?.includes(p.id) && <Trophy className="w-4 h-4 text-primary" />}
                  </span>
                  <span className="block text-sm mt-2">{p.description}</span>
                </button>
              ))}
            </div>
            {!engine.ready && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading engine…</p>}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">{position.description}</CardTitle>
              <p className="text-sm text-muted-foreground">Goal: {OBJECTIVE[position.objective]} · you play {playerColor}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => begin(position)}><RotateCcw className="w-4 h-4 mr-1" /> Restart</Button>
              <Button variant="ghost" size="sm" onClick={() => setPhase('choose')}><ArrowLeft className="w-4 h-4 mr-1" /> Positions</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {outcome && (
              <div className={`p-3 rounded ${outcome.success ? 'bg-green-900/40 text-green-300' : 'bg-red-900/40 text-red-300'}`} role="status">
                <p className="font-semibold">{outcome.success ? 'Goal reached!' : 'Goal not reached'} — {outcome.text}</p>
                {outcome.success && <p className="text-sm">Technique score: {outcome.score}/100 (fewer moves is better)</p>}
              </div>
            )}
            {engine.thinking && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Engine thinking…</p>}
            <div className="max-w-[560px] mx-auto">
              <ChessBoard id="endgame-board" fen={fen} orientation={playerColor} movable={phase === 'playing' ? playerColor : null}
                onMove={handleMove} lastMove={lastMove} />
            </div>
            <p className="text-sm text-muted-foreground text-center">Moves played: {Math.ceil(moves / 2)}</p>
            {outcome && !outcome.success && <Button onClick={() => begin(position)} className="w-full"><Play className="w-4 h-4 mr-2" /> Try again</Button>}
            {params.get('item') && <Link to="/assignments" className="block text-sm text-primary hover:underline">← Back to assignments</Link>}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
