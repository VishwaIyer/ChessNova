import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { BookOpen, Brain, CheckCircle2, Clock, Flame, Play, RotateCcw, Trophy, Upload } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { parseUci } from '@/lib/chess/moves'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Loading } from '@/components/common/States'
import { OPENING_REPERTOIRES, getLinesForColor, parsePGNToLines } from '@/lib/chess/openingRepertoire'
import { calculateMemoryScore, calculateSM2 } from '@/lib/chess/sm2'
import { useTrainingProgress } from '@/hooks/useTrainingProgress'
import { completeAssignmentItem } from '@/lib/dashboard'

const isDue = (p) => Boolean(p?.nextReview) && new Date(p.nextReview) <= new Date()

/**
 * Repertoire drills with spaced repetition (SM-2): the board plays the opponent's moves and the student
 * must recall their own. Lines they know well come back less often. Progress is stored on the server.
 */
export default function OpeningTrainer() {
  const [params] = useSearchParams()
  const { progress, update, loaded, saveError } = useTrainingProgress('OPENINGS')
  const lineProgress = progress.lines || {}
  const imported = useMemo(() => progress.imported || [], [progress.imported])

  const [tab, setTab] = useState('white')
  const [line, setLine] = useState(null)
  const [fen, setFen] = useState(new Chess().fen())
  const [step, setStep] = useState(0)
  const [lastMove, setLastMove] = useState(null)
  const [status, setStatus] = useState('idle') // idle | training | waiting | complete
  const [mistakes, setMistakes] = useState(0)
  const [message, setMessage] = useState('')
  const [assignmentItem, setAssignmentItem] = useState(null)
  const startedFromLink = useRef(false)

  const allLines = useMemo(
    () => [...getLinesForColor('white').map((l) => ({ ...l, color: 'white' })),
      ...getLinesForColor('black').map((l) => ({ ...l, color: 'black' })), ...imported],
    [imported]
  )
  const dueLines = allLines.filter((l) => isDue(lineProgress[l.id]))
  const mastered = Object.values(lineProgress).filter((p) => p.memoryScore >= 80).length

  // Opened from an assignment: /openings?line=ruy-morphy&item=<assignment item id>. Waits for saved
  // progress to load so finishing the line cannot be overwritten by the load arriving later.
  useEffect(() => {
    if (!loaded || startedFromLink.current) return
    const id = params.get('line')
    const found = id && allLines.find((l) => l.id === id)
    if (found) {
      startedFromLink.current = true
      // One-time start from the link once data is ready; not a render loop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAssignmentItem(params.get('item'))
      start(found)
    }
  }, [loaded, params, allLines])

  function start(l) {
    const chess = new Chess()
    let s = 0
    let last = null
    if (l.color === 'black') {
      const first = parseUci(l.moves[0])
      chess.move(first)
      last = [first.from, first.to]
      s = 1
    }
    setLine(l)
    setFen(chess.fen())
    setStep(s)
    setLastMove(last)
    setMistakes(0)
    setStatus('training')
    setMessage(`Your move as ${l.color === 'white' ? 'White' : 'Black'}.`)
  }

  function complete(finalMistakes) {
    setStatus('complete')
    setMessage(finalMistakes === 0 ? 'Perfect — line completed!' : `Line completed with ${finalMistakes} mistake(s).`)
    const quality = finalMistakes === 0 ? 5 : finalMistakes === 1 ? 3 : 2
    update((prev) => {
      const current = prev.lines?.[line.id] || {}
      const attempts = [...(current.attempts || []), { correct: finalMistakes === 0, at: Date.now() }].slice(-10)
      const next = { ...calculateSM2(current, quality), attempts, memoryScore: calculateMemoryScore(attempts) }
      return { ...prev, lines: { ...(prev.lines || {}), [line.id]: next } }
    })
    if (assignmentItem) {
      completeAssignmentItem(assignmentItem).then(() => setMessage((m) => `${m} Assignment item completed ✓`)).catch(() => {})
      setAssignmentItem(null)
    }
  }

  function handleMove({ from, to, promotion }) {
    if (status !== 'training') return false
    const chess = new Chess(fen)
    let move
    try {
      move = chess.move({ from, to, promotion })
    } catch {
      return false
    }
    const uci = move.from + move.to + (move.promotion || '')
    const expected = line.moves[step]
    if (uci !== expected) {
      const expectedSan = new Chess(fen).move(parseUci(expected)).san
      setMistakes((m) => m + 1)
      setMessage(`You played ${move.san}; the repertoire move is ${expectedSan}. Try again.`)
      return false
    }
    setFen(chess.fen())
    setLastMove([move.from, move.to])
    if (step + 1 >= line.moves.length) {
      setStep(step + 1)
      complete(mistakes)
      return true
    }
    setStatus('waiting')
    setMessage('Correct!')
    setTimeout(() => {
      const reply = parseUci(line.moves[step + 1])
      chess.move(reply)
      setFen(chess.fen())
      setLastMove([reply.from, reply.to])
      setStep(step + 2)
      if (step + 2 >= line.moves.length) {
        complete(mistakes)
      } else {
        setStatus('training')
        setMessage('Your move.')
      }
    }, 450)
    return true
  }

  if (!loaded) return <Loading label="Loading your repertoire…" />

  const renderLine = (l) => {
    const p = lineProgress[l.id]
    return (
      <button key={l.id} type="button" onClick={() => start(l)}
        className="w-full flex items-center justify-between gap-2 p-2 rounded bg-background hover:bg-secondary text-left">
        <span className="text-sm">
          {l.name}
          {isDue(p) && <Badge className="ml-2 text-xs">Due</Badge>}
          {!p && <Badge variant="outline" className="ml-2 text-xs">New</Badge>}
        </span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
          {p ? `${p.memoryScore ?? 0}%` : ''}<Play className="w-4 h-4 text-primary" />
        </span>
      </button>
    )
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[22rem_minmax(0,1fr)] items-start">
      <div className="space-y-4">
        <div className="flex gap-2">
          {[['white', 'White'], ['black', 'Black'], ['due', `Due (${dueLines.length})`]].map(([value, label]) => (
            <Button key={value} size="sm" variant={tab === value ? 'default' : 'outline'} onClick={() => setTab(value)} className="flex-1">
              {label}
            </Button>
          ))}
        </div>
        <Card>
          <CardContent className="pt-4 space-y-4 max-h-[60vh] overflow-y-auto">
            {tab === 'due' ? (
              dueLines.length === 0
                ? <p className="text-sm text-muted-foreground flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-400" /> Nothing due for review.</p>
                : dueLines.map(renderLine)
            ) : (
              <>
                {Object.entries(OPENING_REPERTOIRES[tab]).map(([key, opening]) => (
                  <div key={key}>
                    <p className="font-medium flex items-center justify-between">{opening.name}
                      <Badge variant="outline" className="text-xs">{opening.eco}</Badge></p>
                    <p className="text-xs text-muted-foreground mb-2">{opening.description}</p>
                    <div className="space-y-1">{opening.lines.map((l) => renderLine({ ...l, color: tab }))}</div>
                  </div>
                ))}
                {imported.filter((l) => l.color === tab).length > 0 && (
                  <div>
                    <p className="font-medium mb-2">Imported lines</p>
                    <div className="space-y-1">{imported.filter((l) => l.color === tab).map(renderLine)}</div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
        <ImportDialog color={tab === 'black' ? 'black' : 'white'}
          onImport={(lines) => update((prev) => ({ ...prev, imported: [...(prev.imported || []), ...lines] }))} />
        {saveError && <p className="text-sm text-red-400">{saveError}</p>}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              {line ? <><Brain className="w-5 h-5 text-primary" /> {line.name}</> : 'Choose a line to practise'}
            </CardTitle>
            {line && <Button variant="ghost" size="sm" onClick={() => start(line)}><RotateCcw className="w-4 h-4 mr-1" /> Restart</Button>}
          </CardHeader>
          <CardContent className="space-y-3">
            {message && <p className={status === 'complete' ? 'text-green-400' : 'text-foreground'} role="status">{message}</p>}
            <div className="max-w-[560px] mx-auto">
              <ChessBoard id="opening-board" fen={fen} orientation={line?.color || 'white'}
                movable={status === 'training' ? line.color : null} onMove={handleMove} lastMove={lastMove} />
            </div>
            {line && (
              <div>
                <div className="flex justify-between text-sm text-muted-foreground mb-1">
                  <span>Progress</span><span>{Math.min(step, line.moves.length)} / {line.moves.length} moves</span>
                </div>
                <Progress value={(100 * Math.min(step, line.moves.length)) / line.moves.length} className="h-2" />
              </div>
            )}
            {!line && (
              <p className="text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                <BookOpen className="w-4 h-4" /> The board plays the other side; you recall your repertoire moves.
              </p>
            )}
            {params.get('item') && <Link to="/assignments" className="text-sm text-primary hover:underline">← Back to assignments</Link>}
          </CardContent>
        </Card>
        <div className="grid grid-cols-3 gap-4">
          <MiniStat icon={Flame} label="Lines mastered" value={mastered} />
          <MiniStat icon={Clock} label="Due for review" value={dueLines.length} />
          <MiniStat icon={Trophy} label="Lines practised" value={Object.keys(lineProgress).length} />
        </div>
      </div>
    </div>
  )
}

function MiniStat({ icon: Icon, label, value }) {
  return (
    <Card><CardContent className="p-4 text-center">
      <Icon className="w-5 h-5 mx-auto mb-1 text-primary" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </CardContent></Card>
  )
}

function ImportDialog({ color, onImport }) {
  const [open, setOpen] = useState(false)
  const [pgn, setPgn] = useState('')
  const [side, setSide] = useState(color)
  const [feedback, setFeedback] = useState('')

  function handleImport() {
    const { lines, errors } = parsePGNToLines(pgn, side)
    if (lines.length) onImport(lines)
    setFeedback(`${lines.length} line(s) imported.${errors.length ? ` ${errors.length} could not be read: ${errors[0]}` : ''}`)
    if (lines.length && !errors.length) {
      setPgn('')
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full"><Upload className="w-4 h-4 mr-2" /> Import PGN lines</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Import repertoire lines</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Paste one or more games (e.g. a Lichess study export). Each game becomes a line.</p>
        <Textarea value={pgn} onChange={(e) => setPgn(e.target.value)} className="min-h-48 font-mono text-sm"
          placeholder={'[Event "My Najdorf"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *'} />
        <div className="flex gap-2 items-center text-sm">
          I play
          {['white', 'black'].map((c) => (
            <Button key={c} size="sm" variant={side === c ? 'default' : 'outline'} onClick={() => setSide(c)} className="capitalize">{c}</Button>
          ))}
        </div>
        {feedback && <p className="text-sm text-muted-foreground">{feedback}</p>}
        <Button onClick={handleImport} disabled={!pgn.trim()}>Import</Button>
      </DialogContent>
    </Dialog>
  )
}
