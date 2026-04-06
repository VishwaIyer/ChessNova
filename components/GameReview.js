'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useStockfishAnalysis } from '@/lib/stockfish/useStockfishAnalysis'
import { findECO } from '@/lib/chess/ecoData'
import { useChessStore } from '@/store/useChessStore'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Upload,
  Link,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Save,
  BarChart3
} from 'lucide-react'

// Move classification thresholds (centipawns)
const MOVE_THRESHOLDS = {
  brilliant: -50, // Player found a move better than engine expected
  good: 10,
  inaccuracy: 25,
  mistake: 100,
  blunder: 300
}

function classifyMove(cpLoss, isBestMove) {
  if (isBestMove || cpLoss <= 0) return { type: 'good', symbol: '!', color: 'text-green-400' }
  if (cpLoss <= MOVE_THRESHOLDS.good) return { type: 'good', symbol: '!', color: 'text-green-400' }
  if (cpLoss <= MOVE_THRESHOLDS.inaccuracy) return { type: 'inaccuracy', symbol: '?!', color: 'text-yellow-400' }
  if (cpLoss <= MOVE_THRESHOLDS.mistake) return { type: 'mistake', symbol: '?', color: 'text-orange-400' }
  return { type: 'blunder', symbol: '??', color: 'text-red-400' }
}

export default function GameReview() {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  const chessRef = useRef(new Chess())
  
  const [pgnInput, setPgnInput] = useState('')
  const [lichessUrl, setLichessUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  const [gameLoaded, setGameLoaded] = useState(false)
  const [moveHistory, setMoveHistory] = useState([])
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1)
  const [positions, setPositions] = useState([]) // FEN at each position
  const [evaluations, setEvaluations] = useState({}) // eval per position
  const [analyzing, setAnalyzing] = useState(false)
  
  const [openingName, setOpeningName] = useState('')
  const [annotations, setAnnotations] = useState({})
  const [currentAnnotation, setCurrentAnnotation] = useState('')
  const [accuracyWhite, setAccuracyWhite] = useState(null)
  const [accuracyBlack, setAccuracyBlack] = useState(null)
  
  const { isReady, analyzePosition, currentEval, topMoves, analyzing: stockfishAnalyzing } = useStockfishAnalysis()
  const { currentUser } = useChessStore()

  // Initialize board
  useEffect(() => {
    if (boardRef.current && !groundRef.current) {
      groundRef.current = Chessground(boardRef.current, {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        animation: { enabled: true, duration: 200 },
        movable: { free: false, color: undefined },
        draggable: { enabled: false },
        highlight: { lastMove: true, check: true }
      })
    }
  }, [])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gameLoaded) return
      if (e.key === 'ArrowLeft') goToPrevMove()
      if (e.key === 'ArrowRight') goToNextMove()
      if (e.key === 'ArrowUp') goToStart()
      if (e.key === 'ArrowDown') goToEnd()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameLoaded, currentMoveIndex, positions])

  // Update board when position changes
  useEffect(() => {
    if (groundRef.current && positions[currentMoveIndex + 1]) {
      const fen = positions[currentMoveIndex + 1]
      groundRef.current.set({ fen })
      
      // Auto-analyze current position
      if (isReady && !evaluations[currentMoveIndex + 1]) {
        analyzeCurrentPosition()
      }
    } else if (groundRef.current && currentMoveIndex === -1 && positions[0]) {
      groundRef.current.set({ fen: positions[0] })
    }
  }, [currentMoveIndex, positions, isReady])

  const analyzeCurrentPosition = async () => {
    const posIndex = currentMoveIndex + 1
    const fen = positions[posIndex]
    if (!fen || evaluations[posIndex]) return
    
    setAnalyzing(true)
    const result = await analyzePosition(fen, 18)
    if (result) {
      setEvaluations(prev => ({
        ...prev,
        [posIndex]: {
          ...result,
          topMoves: result.topMoves || []
        }
      }))
    }
    setAnalyzing(false)
  }

  const loadPGN = (pgn) => {
    try {
      const chess = new Chess()
      chess.loadPgn(pgn)
      
      const history = chess.history({ verbose: true })
      if (history.length === 0) {
        setError('No moves found in PGN')
        return false
      }
      
      // Build position array
      const posArray = []
      const tempChess = new Chess()
      posArray.push(tempChess.fen())
      
      history.forEach(move => {
        tempChess.move(move)
        posArray.push(tempChess.fen())
      })
      
      setMoveHistory(history)
      setPositions(posArray)
      setCurrentMoveIndex(-1)
      setEvaluations({})
      setAnnotations({})
      setGameLoaded(true)
      setError('')
      
      // Find opening
      const eco = findECO(history.map(m => m.from + m.to))
      setOpeningName(eco ? `${eco.eco}: ${eco.name}` : 'Unknown Opening')
      
      chessRef.current = chess
      
      return true
    } catch (err) {
      setError('Failed to parse PGN: ' + err.message)
      return false
    }
  }

  const handlePGNSubmit = () => {
    if (!pgnInput.trim()) return
    loadPGN(pgnInput)
  }

  const handleLichessImport = async () => {
    if (!lichessUrl.trim()) return
    
    setLoading(true)
    setError('')
    
    try {
      // Extract game ID from URL
      const match = lichessUrl.match(/lichess\.org\/(\w{8})/)
      if (!match) {
        throw new Error('Invalid Lichess URL')
      }
      
      const gameId = match[1]
      const response = await fetch(`/api/lichess/${gameId}`)
      const data = await response.json()
      
      if (data.error) {
        throw new Error(data.error)
      }
      
      loadPGN(data.pgn)
    } catch (err) {
      setError('Failed to import: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const goToStart = () => setCurrentMoveIndex(-1)
  const goToEnd = () => setCurrentMoveIndex(moveHistory.length - 1)
  const goToPrevMove = () => setCurrentMoveIndex(prev => Math.max(-1, prev - 1))
  const goToNextMove = () => setCurrentMoveIndex(prev => Math.min(moveHistory.length - 1, prev + 1))
  const goToMove = (index) => setCurrentMoveIndex(index)

  const analyzeFullGame = async () => {
    if (!gameLoaded || !isReady) return
    
    setAnalyzing(true)
    const newEvals = {}
    
    for (let i = 0; i < positions.length; i++) {
      const result = await analyzePosition(positions[i], 18)
      if (result) {
        newEvals[i] = {
          ...result,
          topMoves: result.topMoves || []
        }
      }
      // Update progress
      setEvaluations(prev => ({ ...prev, ...newEvals }))
    }
    
    // Calculate accuracy
    calculateAccuracy(newEvals)
    setAnalyzing(false)
  }

  const calculateAccuracy = (evals) => {
    let whiteTotal = 0, whiteMoves = 0
    let blackTotal = 0, blackMoves = 0
    
    for (let i = 1; i < positions.length; i++) {
      const prevEval = evals[i - 1]
      const currEval = evals[i]
      if (!prevEval || !currEval) continue
      
      const move = moveHistory[i - 1]
      const isWhite = move.color === 'w'
      
      // Calculate centipawn loss
      const prevScore = prevEval.eval?.score || 0
      const currScore = currEval.eval?.score || 0
      const cpLoss = isWhite ? (prevScore - currScore) : (currScore - prevScore)
      
      // Accuracy: % of moves within 25cp of best
      if (isWhite) {
        whiteMoves++
        if (cpLoss <= 25) whiteTotal++
      } else {
        blackMoves++
        if (cpLoss <= 25) blackTotal++
      }
    }
    
    setAccuracyWhite(whiteMoves > 0 ? Math.round((whiteTotal / whiteMoves) * 100) : null)
    setAccuracyBlack(blackMoves > 0 ? Math.round((blackTotal / blackMoves) * 100) : null)
  }

  const getMoveClassification = (moveIndex) => {
    if (moveIndex < 0) return null
    
    const prevEval = evaluations[moveIndex]
    const currEval = evaluations[moveIndex + 1]
    if (!prevEval || !currEval) return null
    
    const move = moveHistory[moveIndex]
    const isWhite = move.color === 'w'
    
    const prevScore = prevEval.eval?.score || 0
    const currScore = currEval.eval?.score || 0
    const cpLoss = Math.abs(isWhite ? (prevScore - currScore) : (currScore - prevScore))
    
    // Check if it was the best move
    const bestMove = prevEval.topMoves?.[0]?.bestMove
    const playedMove = move.from + move.to
    const isBestMove = bestMove === playedMove
    
    return classifyMove(cpLoss, isBestMove)
  }

  const saveAnnotation = async () => {
    const key = currentMoveIndex
    setAnnotations(prev => ({ ...prev, [key]: currentAnnotation }))
    
    // Save to Supabase if logged in
    if (currentUser) {
      // TODO: Save to Supabase
    }
  }

  const getEvalBar = () => {
    const posIndex = currentMoveIndex + 1
    const evalData = evaluations[posIndex]
    if (!evalData?.eval) return 50 // Neutral
    
    const score = evalData.eval.score
    if (evalData.eval.isMate) {
      return score > 0 ? 100 : 0
    }
    
    // Convert centipawns to percentage (capped at +/-5)
    const capped = Math.max(-500, Math.min(500, score))
    return 50 + (capped / 10)
  }

  const formatEval = (evalData) => {
    if (!evalData?.eval) return '0.00'
    return evalData.eval.scoreDisplay || '0.00'
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {!gameLoaded ? (
        // Import Section
        <Card className="bg-[#161b22] border-[#30363d] max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-[#f5f0e8]">Import Game</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="pgn" className="w-full">
              <TabsList className="bg-[#0d1117] border border-[#30363d]">
                <TabsTrigger value="pgn" className="data-[state=active]:bg-[#30363d]">
                  <Upload className="w-4 h-4 mr-2" /> Paste PGN
                </TabsTrigger>
                <TabsTrigger value="lichess" className="data-[state=active]:bg-[#30363d]">
                  <Link className="w-4 h-4 mr-2" /> Lichess URL
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="pgn" className="mt-4">
                <Textarea
                  value={pgnInput}
                  onChange={(e) => setPgnInput(e.target.value)}
                  placeholder="Paste your PGN here..."
                  className="min-h-[200px] bg-[#0d1117] border-[#30363d] text-[#f5f0e8] font-mono text-sm"
                />
                <Button 
                  onClick={handlePGNSubmit}
                  className="mt-4 bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  Load Game
                </Button>
              </TabsContent>
              
              <TabsContent value="lichess" className="mt-4">
                <Input
                  value={lichessUrl}
                  onChange={(e) => setLichessUrl(e.target.value)}
                  placeholder="https://lichess.org/xxxxxxxx"
                  className="bg-[#0d1117] border-[#30363d] text-[#f5f0e8]"
                />
                <Button 
                  onClick={handleLichessImport}
                  disabled={loading}
                  className="mt-4 bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Import Game
                </Button>
              </TabsContent>
            </Tabs>
            
            {error && (
              <div className="mt-4 p-3 bg-red-900/30 border border-red-500 rounded text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        // Game Review Section
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Move List */}
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader className="pb-2">
              <CardTitle className="text-[#f5f0e8] text-lg">Moves</CardTitle>
              <p className="text-sm text-[#8b949e]">{openingName}</p>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] pr-4">
                <div className="grid grid-cols-2 gap-1 text-sm">
                  {moveHistory.map((move, index) => {
                    const isWhite = index % 2 === 0
                    const moveNum = Math.floor(index / 2) + 1
                    const classification = getMoveClassification(index)
                    const isActive = currentMoveIndex === index
                    
                    return (
                      <button
                        key={index}
                        onClick={() => goToMove(index)}
                        className={`text-left px-2 py-1 rounded ${
                          isActive 
                            ? 'bg-[#f0c040]/20 text-[#f0c040]' 
                            : 'hover:bg-[#30363d] text-[#f5f0e8]'
                        }`}
                      >
                        {isWhite && <span className="text-[#8b949e] mr-1">{moveNum}.</span>}
                        {move.san}
                        {classification && (
                          <span className={`ml-1 ${classification.color}`}>
                            {classification.symbol}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </ScrollArea>
              
              {/* Accuracy Display */}
              {accuracyWhite !== null && (
                <div className="mt-4 pt-4 border-t border-[#30363d]">
                  <h4 className="text-[#f5f0e8] text-sm font-medium mb-2">Accuracy</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#f5f0e8]">White: {accuracyWhite}%</span>
                    <span className="text-[#8b949e]">Black: {accuracyBlack}%</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Center Column - Board */}
          <div className="flex flex-col items-center">
            {/* Eval Bar + Board */}
            <div className="flex gap-2">
              {/* Eval Bar */}
              <div className="w-6 h-[400px] bg-[#8b949e] rounded overflow-hidden">
                <div 
                  className="bg-[#f5f0e8] transition-all duration-300"
                  style={{ height: `${getEvalBar()}%` }}
                />
              </div>
              
              {/* Board */}
              <div 
                ref={boardRef} 
                className="chess-board"
                style={{ width: '400px', height: '400px' }}
              />
            </div>
            
            {/* Eval Display */}
            <div className="mt-2 text-center">
              <span className="text-2xl font-bold text-[#f5f0e8]">
                {formatEval(evaluations[currentMoveIndex + 1])}
              </span>
              {stockfishAnalyzing && (
                <span className="ml-2 text-[#8b949e] text-sm">
                  <Loader2 className="w-4 h-4 inline animate-spin" /> analyzing...
                </span>
              )}
            </div>
            
            {/* Navigation Controls */}
            <div className="flex gap-2 mt-4">
              <Button variant="outline" size="icon" onClick={goToStart} className="border-[#30363d]">
                <ChevronsLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goToPrevMove} className="border-[#30363d]">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goToNextMove} className="border-[#30363d]">
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goToEnd} className="border-[#30363d]">
                <ChevronsRight className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Analyze Button */}
            <Button
              onClick={analyzeFullGame}
              disabled={analyzing || !isReady}
              className="mt-4 bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
            >
              {analyzing ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Analyzing...</>
              ) : (
                <><BarChart3 className="w-4 h-4 mr-2" /> Analyze Full Game</>
              )}
            </Button>
            
            {/* Stockfish Status */}
            <div className="mt-2 text-xs text-[#8b949e]">
              Stockfish: {isReady ? (
                <span className="text-green-400">Ready (Depth 18)</span>
              ) : (
                <span className="text-yellow-400">Loading...</span>
              )}
            </div>
          </div>
          
          {/* Right Column - Analysis */}
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader className="pb-2">
              <CardTitle className="text-[#f5f0e8] text-lg">Analysis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Top 3 Engine Moves */}
              <div>
                <h4 className="text-[#8b949e] text-sm mb-2">Top Engine Moves</h4>
                <div className="space-y-2">
                  {(evaluations[currentMoveIndex + 1]?.topMoves || []).slice(0, 3).map((move, i) => (
                    <div key={i} className="flex justify-between items-center p-2 bg-[#0d1117] rounded">
                      <span className="text-[#f5f0e8] font-mono">
                        {i + 1}. {move.bestMove}
                      </span>
                      <Badge variant="outline" className="border-[#30363d] text-[#8b949e]">
                        {move.scoreDisplay}
                      </Badge>
                    </div>
                  ))}
                  {(!evaluations[currentMoveIndex + 1]?.topMoves || evaluations[currentMoveIndex + 1]?.topMoves.length === 0) && (
                    <p className="text-[#8b949e] text-sm">Click "Analyze Full Game" to see engine lines</p>
                  )}
                </div>
              </div>
              
              {/* Move Classification Legend */}
              <div>
                <h4 className="text-[#8b949e] text-sm mb-2">Move Classification</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-green-400">!</span>
                    <span className="text-[#8b949e]">Good (0-10cp)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400">?!</span>
                    <span className="text-[#8b949e]">Inaccuracy (11-25cp)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-orange-400">?</span>
                    <span className="text-[#8b949e]">Mistake (26-100cp)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-red-400">??</span>
                    <span className="text-[#8b949e]">Blunder (100+cp)</span>
                  </div>
                </div>
              </div>
              
              {/* Annotation Editor */}
              <div>
                <h4 className="text-[#8b949e] text-sm mb-2">Notes (Move {currentMoveIndex + 1})</h4>
                <Textarea
                  value={annotations[currentMoveIndex] || currentAnnotation}
                  onChange={(e) => setCurrentAnnotation(e.target.value)}
                  placeholder="Add your notes for this position..."
                  className="min-h-[100px] bg-[#0d1117] border-[#30363d] text-[#f5f0e8] text-sm"
                />
                <Button
                  onClick={saveAnnotation}
                  size="sm"
                  className="mt-2 bg-[#30363d] hover:bg-[#484f58]"
                >
                  <Save className="w-3 h-3 mr-1" /> Save Note
                </Button>
              </div>
              
              {/* New Game Button */}
              <Button
                onClick={() => setGameLoaded(false)}
                variant="outline"
                className="w-full border-[#30363d] text-[#8b949e] hover:text-[#f5f0e8]"
              >
                Load Different Game
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
