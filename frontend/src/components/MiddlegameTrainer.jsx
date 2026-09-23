import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import {
  Brain, Calculator, CheckCircle2, Flag, Grid3X3, Home, Loader2, Repeat, RotateCcw, Shield, Target, TrendingUp, XCircle, Zap,
} from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChessBoard from '@/components/board/ChessBoard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Loading } from '@/components/common/States'
import { useActiveLiveGame } from '@/hooks/useActiveLiveGame'
import { getAllThemes, getRandomPosition, MIDDLEGAME_THEMES } from '@/lib/chess/middlegameData'
import { useTrainingProgress } from '@/hooks/useTrainingProgress'
import { useStockfishAnalysis } from '@/lib/stockfish/useStockfishAnalysis'
import { formatScore } from '@/lib/stockfish/uci'
import { completeAssignmentItem } from '@/lib/dashboard'

const THEME_ICONS = {
  pawnStructure: Grid3X3, pieceActivity: Zap, weakSquares: Target, outpost: Flag,
  kingSafety: Shield, initiative: TrendingUp, exchangeSacrifice: Repeat, fortress: Home,
}

function findPosition(id) {
  for (const theme of Object.values(MIDDLEGAME_THEMES)) {
    const position = theme.positions.find((p) => p.id === id)
    if (position) return { themeId: theme.id, position }
  }
  return null
}

/** Strategy quizzes on typical middlegame positions, plus a calculation drill checked against the engine. */
export default function MiddlegameTrainer() {
  const [params] = useSearchParams()
  const { progress, update, loaded, saveError } = useTrainingProgress('MIDDLEGAME')
  // Opened from an assignment: /middlegame?position=ps-001&item=<assignment item id>
  const [linked] = useState(() => findPosition(params.get('position') || ''))
  const [mode, setMode] = useState('drill')
  const [themeId, setThemeId] = useState(linked?.themeId ?? null)
  const [position, setPosition] = useState(linked?.position ?? null)
  const [answer, setAnswer] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [assignmentItem, setAssignmentItem] = useState(linked ? params.get('item') : null)
  const themes = getAllThemes()

  function startDrill(id) {
    setThemeId(id)
    setPosition(getRandomPosition(id))
    setAnswer(null)
    setRevealed(false)
  }

  function submit() {
    const correct = Boolean(position.options.find((o) => o.id === answer)?.correct)
    setRevealed(true)
    update((prev) => {
      const t = prev[themeId] || { attempts: [], correct: 0, total: 0 }
      return {
        ...prev,
        [themeId]: {
          attempts: [...(t.attempts || []), { correct, at: Date.now(), positionId: position.id }].slice(-20),
          correct: t.correct + (correct ? 1 : 0),
          total: t.total + 1,
        },
      }
    })
    if (assignmentItem) {
      completeAssignmentItem(assignmentItem).catch(() => {})
      setAssignmentItem(null)
    }
  }

  const accuracy = (id) => {
    const t = progress[id]
    return t?.total ? Math.round((100 * t.correct) / t.total) : 0
  }
  const trend = useMemo(() => {
    const attempts = progress[themeId]?.attempts || []
    return attempts.map((_, i) => {
      const window = attempts.slice(Math.max(0, i - 4), i + 1)
      return { attempt: i + 1, accuracy: Math.round((100 * window.filter((a) => a.correct).length) / window.length) }
    })
  }, [progress, themeId])

  if (!loaded) return <Loading />
  const orientation = position ? (position.fen.split(' ')[1] === 'w' ? 'white' : 'black') : 'white'

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <Button variant={mode === 'drill' ? 'default' : 'outline'} onClick={() => setMode('drill')}><Brain className="w-4 h-4 mr-2" /> Strategy drill</Button>
        <Button variant={mode === 'calc' ? 'default' : 'outline'} onClick={() => setMode('calc')}><Calculator className="w-4 h-4 mr-2" /> Calculation</Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)] items-start">
        <Card>
          <CardHeader><CardTitle className="text-lg">Themes</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {themes.map((t) => {
              const Icon = THEME_ICONS[t.id] || Target
              const acc = accuracy(t.id)
              return (
                <button key={t.id} type="button" onClick={() => startDrill(t.id)}
                  className={`w-full text-left p-3 rounded border ${themeId === t.id ? 'border-primary bg-primary/10' : 'border-transparent bg-background hover:bg-secondary'}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm"><Icon className="w-4 h-4" />{t.name}</span>
                    <Badge variant="outline" className={acc >= 70 ? 'text-green-400' : acc >= 50 ? 'text-yellow-400' : ''}>{acc}%</Badge>
                  </span>
                  <span className="block text-xs text-muted-foreground mt-1">{t.description}</span>
                </button>
              )
            })}
            {saveError && <p className="text-sm text-red-400">{saveError}</p>}
          </CardContent>
        </Card>

        {!position ? (
          <Card><CardContent className="py-16 text-center text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />Choose a theme to get a position.
          </CardContent></Card>
        ) : (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">{position.theme}</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => startDrill(themeId)}><RotateCcw className="w-4 h-4 mr-1" /> New position</Button>
            </CardHeader>
            <CardContent className="grid gap-6 xl:grid-cols-2">
              <ChessBoard id="middlegame-board" fen={position.fen} orientation={orientation} />
              {mode === 'drill' ? (
                <div className="space-y-3">
                  <p>{position.question}</p>
                  {position.options.map((o) => {
                    let style = answer === o.id ? 'border-primary bg-primary/10' : 'border-border hover:border-muted-foreground'
                    if (revealed && o.correct) style = 'border-green-500 bg-green-900/30 text-green-300'
                    else if (revealed && answer === o.id) style = 'border-red-500 bg-red-900/30 text-red-300'
                    return (
                      <button key={o.id} type="button" disabled={revealed} onClick={() => setAnswer(o.id)}
                        className={`w-full text-left p-3 rounded border ${style}`}>
                        <strong className="mr-2">{o.id.toUpperCase()}.</strong>{o.text}
                        {revealed && o.correct && <CheckCircle2 className="w-4 h-4 inline ml-2" />}
                        {revealed && answer === o.id && !o.correct && <XCircle className="w-4 h-4 inline ml-2" />}
                      </button>
                    )
                  })}
                  {!revealed ? (
                    <Button onClick={submit} disabled={!answer}>Check answer</Button>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">{position.explanation}</p>
                      <Button onClick={() => startDrill(themeId)}>Next position</Button>
                    </div>
                  )}
                  {params.get('item') && <Link to="/assignments" className="block text-sm text-primary hover:underline">← Back to assignments</Link>}
                </div>
              ) : (
                <CalculationDrill key={position.id} fen={position.fen} />
              )}
            </CardContent>
            {mode === 'drill' && trend.length > 1 && (
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">Accuracy (last 5 answers, rolling)</p>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
                      <XAxis dataKey="attempt" stroke="#8b949e" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#8b949e" fontSize={12} width={32} />
                      <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d' }} />
                      <Line type="monotone" dataKey="accuracy" stroke="#f0c040" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}

/** The student writes down the line they calculated, then compares it with Stockfish's main line. */
function CalculationDrill({ fen }) {
  const liveGame = useActiveLiveGame()
  const engine = useStockfishAnalysis()
  const [line, setLine] = useState('')
  const [result, setResult] = useState(null)

  async function compare() {
    const analysis = await engine.analyze(fen, { depth: 16, lines: 1 })
    if (!analysis?.lines?.length) return
    const best = analysis.lines[0]
    const chess = new Chess(fen)
    const san = []
    for (const uci of best.pv.slice(0, 8)) {
      try {
        san.push(chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san)
      } catch {
        break
      }
    }
    setResult({ san, score: formatScore(best) })
  }

  if (liveGame) return <p className="text-muted-foreground">The engine is paused while you have a live game.</p>
  return (
    <div className="space-y-3">
      <p>Calculate the best continuation (both sides) before looking at the answer.</p>
      <Input value={line} onChange={(e) => setLine(e.target.value)} placeholder="e.g. Nxe5 dxe5 Qh5 g6" />
      <Button onClick={compare} disabled={!line.trim() || !engine.ready || engine.analyzing}>
        {engine.analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Compare with the engine'}
      </Button>
      {result && (
        <div className="rounded border border-border p-3 text-sm space-y-1">
          <p><span className="text-muted-foreground">Your line:</span> {line}</p>
          <p><span className="text-muted-foreground">Engine line:</span> <span className="font-mono">{result.san.join(' ')}</span></p>
          <p><span className="text-muted-foreground">Evaluation:</span> {result.score}</p>
        </div>
      )}
      {engine.error && <p className="text-sm text-red-400">{engine.error}</p>}
    </div>
  )
}
