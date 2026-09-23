import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { CheckCircle2, ChevronRight, Eye, Lightbulb, Loader2, Play, XCircle } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { parseUci } from '@/lib/chess/moves'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getNextPuzzle, getPuzzle, submitAttempt } from '@/lib/puzzles'
import { errorCode, errorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

const THEMES = [
  ['', 'Any theme'], ['mateIn1', 'Mate in 1'], ['mateIn2', 'Mate in 2'], ['mateIn3', 'Mate in 3'],
  ['fork', 'Fork'], ['pin', 'Pin'], ['skewer', 'Skewer'], ['discoveredAttack', 'Discovered attack'],
  ['backRankMate', 'Back rank'], ['hangingPiece', 'Hanging piece'], ['sacrifice', 'Sacrifice'],
  ['deflection', 'Deflection'], ['opening', 'Opening'], ['middlegame', 'Middlegame'], ['endgame', 'Endgame'],
]

/**
 * Puzzles come from the server near the student's puzzle rating. The board plays the opponent's replies;
 * the student's moves are sent to the server, which checks them and updates the rating. Opened from an
 * assignment (?puzzle=…&item=…) a solved puzzle ticks off that assignment item.
 */
export default function PuzzleTrainer() {
  const [params] = useSearchParams()
  const assignedPuzzle = params.get('puzzle')
  const assignmentItem = params.get('item')
  const user = useAuthStore((s) => s.user)

  const [theme, setTheme] = useState('')
  const [puzzle, setPuzzle] = useState(null)
  const [fen, setFen] = useState(null)
  const [step, setStep] = useState(0)
  const [played, setPlayed] = useState([])
  const [lastMove, setLastMove] = useState(null)
  const [status, setStatus] = useState('idle') // idle | loading | playing | replying | solved | failed | empty
  const [arrows, setArrows] = useState([])
  const [hint, setHint] = useState(0)
  const [result, setResult] = useState(null)
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(user?.student?.puzzleRating ?? null)
  const [solutionStep, setSolutionStep] = useState(null)
  const startedAt = useRef(0)

  const start = useCallback((p) => {
    setPuzzle(p)
    setFen(p.fen)
    setStep(0)
    setPlayed([])
    setLastMove(p.lastMove ? [p.lastMove.slice(0, 2), p.lastMove.slice(2, 4)] : null)
    setArrows([])
    setHint(0)
    setResult(null)
    setSolutionStep(null)
    setStatus('playing')
    setMessage(`${p.playerColor === 'white' ? 'White' : 'Black'} to move. Find the best move.`)
    startedAt.current = Date.now()
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    setMessage('')
    try {
      start(assignedPuzzle ? await getPuzzle(assignedPuzzle) : await getNextPuzzle(theme || undefined))
    } catch (err) {
      if (errorCode(err) === 'NOT_FOUND') {
        setStatus('empty')
      } else {
        setStatus('idle')
        setMessage(errorMessage(err, 'Could not load a puzzle.'))
      }
    }
  }, [assignedPuzzle, theme, start])

  useEffect(() => {
    if (assignedPuzzle) load()
  }, [assignedPuzzle, load])

  async function finish(solved, moves) {
    setStatus(solved ? 'solved' : 'failed')
    setMessage(solved ? 'Correct! Puzzle solved.' : 'Not the best move.')
    try {
      const r = await submitAttempt(puzzle.id, {
        moves,
        timeMs: Math.min(3_600_000, Date.now() - startedAt.current),
        assignmentItemId: assignmentItem || undefined,
      })
      setResult(r)
      setRating(r.ratingAfter)
    } catch (err) {
      setMessage((m) => `${m} (${errorMessage(err, 'result not saved')})`)
    }
  }

  function handleMove({ from, to, promotion }) {
    if (status !== 'playing') return false
    const chess = new Chess(fen)
    let move
    try {
      move = chess.move({ from, to, promotion })
    } catch {
      return false
    }
    const uci = move.from + move.to + (move.promotion || '')
    const expected = puzzle.solution[step]
    const isLastStudentMove = step >= puzzle.solution.length - 1
    const correct = uci === expected || (isLastStudentMove && chess.isCheckmate())
    const moves = [...played, uci]
    setFen(chess.fen())
    setLastMove([move.from, move.to])
    setPlayed(moves)
    setArrows([])

    if (!correct) {
      finish(false, moves)
      return true
    }
    if (isLastStudentMove) {
      finish(true, moves)
      return true
    }
    // Correct so far: the opponent replies after a short pause.
    setStatus('replying')
    setMessage('Correct! Keep going…')
    const reply = puzzle.solution[step + 1]
    setTimeout(() => {
      const next = new Chess(chess.fen())
      const r = parseUci(reply)
      next.move({ from: r.from, to: r.to, promotion: r.promotion })
      setFen(next.fen())
      setLastMove([r.from, r.to])
      setStep(step + 2)
      setHint(0)
      setStatus('playing')
      setMessage('Your move.')
    }, 450)
    return true
  }

  function showHint() {
    const { from, to } = parseUci(puzzle.solution[step])
    const level = hint + 1
    setHint(level)
    setArrows(level === 1 ? [{ from, to: from, color: 'rgba(240,192,64,0.9)' }] : [{ from, to, color: 'rgba(240,192,64,0.9)' }])
    setMessage(level === 1 ? 'Hint: the highlighted piece moves.' : 'Hint: here is the move.')
  }

  function showSolution() {
    setFen(puzzle.fen)
    setLastMove(null)
    setSolutionStep(0)
    const { from, to } = parseUci(puzzle.solution[0])
    setArrows([{ from, to }])
    setMessage('Solution — move 1')
  }

  function nextSolutionMove() {
    const chess = new Chess(fen)
    const current = parseUci(puzzle.solution[solutionStep])
    chess.move({ from: current.from, to: current.to, promotion: current.promotion })
    setFen(chess.fen())
    setLastMove([current.from, current.to])
    const nextIndex = solutionStep + 1
    if (nextIndex < puzzle.solution.length) {
      const { from, to } = parseUci(puzzle.solution[nextIndex])
      setArrows([{ from, to }])
      setSolutionStep(nextIndex)
      setMessage(`Solution — move ${nextIndex + 1}`)
    } else {
      setArrows([])
      setSolutionStep(null)
      setMessage('End of the solution.')
    }
  }

  const finished = status === 'solved' || status === 'failed'

  return (
    <div className="grid gap-6 2xl:grid-cols-[1fr_minmax(0,560px)_1fr] items-start">
      <div className="space-y-4 order-2 2xl:order-1">
        <Card>
          <CardHeader><CardTitle className="text-lg">{assignedPuzzle ? 'Assigned puzzle' : 'Puzzle practice'}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {!assignedPuzzle && (
              <select
                aria-label="Puzzle theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                {THEMES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            )}
            {assignedPuzzle ? (
              <Link to="/assignments" className="block text-sm text-primary hover:underline">← Back to assignments</Link>
            ) : (
              <Button onClick={load} disabled={status === 'loading'} className="w-full font-semibold">
                {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Play className="w-4 h-4 mr-2" />{puzzle ? 'Next puzzle' : 'Start'}</>}
              </Button>
            )}
            {status === 'playing' && (
              <Button variant="outline" onClick={showHint} disabled={hint >= 2} className="w-full">
                <Lightbulb className="w-4 h-4 mr-2 text-yellow-400" /> Hint ({2 - hint} left)
              </Button>
            )}
            {finished && solutionStep === null && status === 'failed' && (
              <Button variant="outline" onClick={showSolution} className="w-full"><Eye className="w-4 h-4 mr-2" /> Show solution</Button>
            )}
            {solutionStep !== null && (
              <Button variant="outline" onClick={nextSolutionMove} className="w-full"><ChevronRight className="w-4 h-4 mr-2" /> Next move</Button>
            )}
            {finished && assignedPuzzle && status === 'failed' && (
              <Button onClick={load} className="w-full">Try again</Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="order-1 2xl:order-2 space-y-3 w-full max-w-[560px] mx-auto">
        {message && (
          <div className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
            status === 'solved' ? 'bg-green-900/50 text-green-300' : status === 'failed' ? 'bg-red-900/50 text-red-300' : 'bg-card'}`}
            role="status">
            {status === 'solved' && <CheckCircle2 className="w-5 h-5" />}
            {status === 'failed' && <XCircle className="w-5 h-5" />}
            {message}
          </div>
        )}
        {status === 'empty' ? (
          <Card><CardContent className="py-16 text-center text-muted-foreground">
            No puzzles are available yet. Your coach will add them to the puzzle bank soon.
          </CardContent></Card>
        ) : fen ? (
          <ChessBoard
            id="puzzle-board"
            fen={fen}
            orientation={puzzle?.playerColor || 'white'}
            movable={status === 'playing' ? puzzle.playerColor : null}
            onMove={handleMove}
            lastMove={lastMove}
            arrows={arrows}
          />
        ) : (
          <Card><CardContent className="py-16 text-center text-muted-foreground">
            Press <strong>Start</strong> for a puzzle matched to your rating.
          </CardContent></Card>
        )}
        {puzzle && (
          <div className="flex flex-wrap gap-2 justify-center">
            <Badge variant="outline">Rating {puzzle.rating}</Badge>
            {puzzle.themes.slice(0, 4).map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
          </div>
        )}
      </div>

      <div className="space-y-4 order-3">
        <Card>
          <CardHeader><CardTitle className="text-lg">Your puzzle rating</CardTitle></CardHeader>
          <CardContent>
            <p className="text-4xl font-bold text-primary">{rating ?? '—'}</p>
            {result && (
              <p className={`text-sm mt-1 ${result.ratingChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {result.ratingChange >= 0 ? '+' : ''}{result.ratingChange} this puzzle
              </p>
            )}
            {result?.assignmentItemCompleted && (
              <p className="text-sm text-green-400 mt-2">Assignment item completed ✓</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
