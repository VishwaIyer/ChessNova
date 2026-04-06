'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useChessStore } from '@/store/useChessStore'
import { useStockfish } from '@/lib/stockfish/useStockfish'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StreakCalendar from '@/components/StreakCalendar'
import {
  Lightbulb,
  RotateCcw,
  Play,
  CheckCircle2,
  XCircle,
  Timer,
  Flame,
  Trophy,
  ChevronRight,
  Eye,
  Loader2
} from 'lucide-react'

const PUZZLE_THEMES = [
  { value: 'fork', label: 'Fork' },
  { value: 'pin', label: 'Pin' },
  { value: 'skewer', label: 'Skewer' },
  { value: 'backRankMate', label: 'Back Rank Mate' },
  { value: 'mateIn1', label: 'Mate in 1' },
  { value: 'mateIn2', label: 'Mate in 2' },
  { value: 'discoveredAttack', label: 'Discovered Attack' },
  { value: 'deflection', label: 'Deflection' },
  { value: 'interference', label: 'Interference' },
  { value: 'zugzwang', label: 'Zugzwang' },
  { value: 'clearance', label: 'Clearance' },
  { value: 'quietMove', label: 'Quiet Move' },
  { value: 'endgame', label: 'Endgame' },
  { value: 'long', label: 'Long' },
  { value: 'short', label: 'Short' },
  { value: 'trappedPiece', label: 'Trapped Piece' },
  { value: 'sacrifice', label: 'Sacrifice' },
  { value: 'kingsideAttack', label: 'Kingside Attack' },
  { value: 'queensideAttack', label: 'Queenside Attack' },
  { value: 'attraction', label: 'Attraction' },
  { value: 'overloading', label: 'Overloading' }
]

const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner (800-1200)' },
  { value: 'club', label: 'Club (1200-1800)' },
  { value: 'advanced', label: 'Advanced (1800+)' }
]

export default function PuzzleTrainer() {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  const chessRef = useRef(new Chess())
  const timerRef = useRef(null)
  
  const [selectedThemes, setSelectedThemes] = useState([])
  const [difficulty, setDifficulty] = useState('club')
  const [loading, setLoading] = useState(false)
  const [displayTime, setDisplayTime] = useState(0)
  const [arrows, setArrows] = useState([])
  const [solutionStep, setSolutionStep] = useState(0)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')
  
  const { isReady: stockfishReady, evaluate } = useStockfish()
  
  const {
    puzzleSession,
    startPuzzle,
    updateCurrentFen,
    advanceMoveIndex,
    puzzleSuccess,
    puzzleFailed,
    useHint,
    showSolution,
    resetPuzzleSession,
    currentUser
  } = useChessStore()

  // Initialize board
  useEffect(() => {
    if (boardRef.current && !groundRef.current) {
      groundRef.current = Chessground(boardRef.current, {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        animation: { enabled: true, duration: 200 },
        movable: {
          free: false,
          color: 'white',
          showDests: true,
          dests: new Map()
        },
        draggable: {
          enabled: true,
          showGhost: true
        },
        highlight: {
          lastMove: true,
          check: true
        },
        drawable: {
          enabled: true,
          visible: true,
          autoShapes: []
        },
        events: {
          move: handleMove
        }
      })
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // Timer effect
  useEffect(() => {
    if (puzzleSession.status === 'playing') {
      timerRef.current = setInterval(() => {
        setDisplayTime(Date.now() - puzzleSession.startTime)
      }, 100)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [puzzleSession.status, puzzleSession.startTime])

  // Update board when puzzle changes
  useEffect(() => {
    if (groundRef.current && puzzleSession.currentFen) {
      updateBoardState(puzzleSession.currentFen)
    }
  }, [puzzleSession.currentFen, puzzleSession.playerColor])

  // Draw arrows for solution
  useEffect(() => {
    if (groundRef.current && arrows.length > 0) {
      groundRef.current.setAutoShapes(arrows.map(arrow => ({
        orig: arrow.from,
        dest: arrow.to,
        brush: arrow.brush || 'green'
      })))
    } else if (groundRef.current) {
      groundRef.current.setAutoShapes([])
    }
  }, [arrows])

  const updateBoardState = useCallback((fen) => {
    if (!groundRef.current) return
    
    chessRef.current.load(fen)
    const turn = chessRef.current.turn() === 'w' ? 'white' : 'black'
    
    // Calculate legal moves
    const dests = new Map()
    const moves = chessRef.current.moves({ verbose: true })
    moves.forEach(move => {
      const from = move.from
      const to = move.to
      if (!dests.has(from)) {
        dests.set(from, [])
      }
      dests.get(from).push(to)
    })
    
    const isPlayerTurn = puzzleSession.status === 'playing' && 
      turn === puzzleSession.playerColor
    
    groundRef.current.set({
      fen,
      orientation: puzzleSession.playerColor || 'white',
      turnColor: turn,
      movable: {
        free: false,
        color: isPlayerTurn ? turn : undefined,
        dests: isPlayerTurn ? dests : new Map(),
        showDests: true
      },
      check: chessRef.current.isCheck()
    })
  }, [puzzleSession.status, puzzleSession.playerColor])

  const handleMove = useCallback((orig, dest) => {
    if (puzzleSession.status !== 'playing') return
    
    const chess = chessRef.current
    const move = chess.move({ from: orig, to: dest, promotion: 'q' })
    
    if (!move) {
      // Invalid move - reset board
      updateBoardState(puzzleSession.currentFen)
      return
    }
    
    // Check if move matches solution
    const expectedMove = puzzleSession.solutionMoves[puzzleSession.currentMoveIndex]
    const playerMove = orig + dest
    
    if (expectedMove && (playerMove === expectedMove || 
        playerMove === expectedMove.substring(0, 4))) {
      // Correct move!
      const newFen = chess.fen()
      updateCurrentFen(newFen)
      advanceMoveIndex()
      
      // Check if puzzle is complete
      if (puzzleSession.currentMoveIndex + 1 >= puzzleSession.solutionMoves.length) {
        // Puzzle solved!
        setMessage('Excellent! Puzzle solved!')
        setMessageType('success')
        puzzleSuccess()
        savePuzzleResult(true)
      } else {
        // Make opponent's response
        setMessage('Correct! Finding opponent response...')
        setMessageType('info')
        setTimeout(() => makeOpponentMove(newFen), 500)
      }
    } else {
      // Wrong move
      setMessage('Incorrect move. Try again or view solution.')
      setMessageType('error')
      puzzleFailed()
      savePuzzleResult(false)
      
      // Reset to current position
      chess.load(puzzleSession.currentFen)
      updateBoardState(puzzleSession.currentFen)
    }
  }, [puzzleSession, updateCurrentFen, advanceMoveIndex, puzzleSuccess, puzzleFailed])

  const makeOpponentMove = useCallback((fen) => {
    const chess = new Chess(fen)
    const opponentMoveIndex = puzzleSession.currentMoveIndex + 1
    const opponentMove = puzzleSession.solutionMoves[opponentMoveIndex]
    
    if (opponentMove) {
      const from = opponentMove.substring(0, 2)
      const to = opponentMove.substring(2, 4)
      const promotion = opponentMove.length > 4 ? opponentMove[4] : undefined
      
      const move = chess.move({ from, to, promotion })
      if (move) {
        const newFen = chess.fen()
        updateCurrentFen(newFen)
        advanceMoveIndex()
        setMessage('Your turn')
        setMessageType('info')
        
        // Check if this was the last move
        if (opponentMoveIndex + 1 >= puzzleSession.solutionMoves.length) {
          setMessage('Excellent! Puzzle solved!')
          setMessageType('success')
          puzzleSuccess()
          savePuzzleResult(true)
        }
      }
    }
  }, [puzzleSession.currentMoveIndex, puzzleSession.solutionMoves, updateCurrentFen, advanceMoveIndex, puzzleSuccess])

  const savePuzzleResult = async (solved) => {
    if (!currentUser || !puzzleSession.puzzle) return
    
    try {
      await fetch('/api/puzzles/daily', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          puzzleId: puzzleSession.puzzle.id,
          solved,
          time: Date.now() - puzzleSession.startTime,
          rating: puzzleSession.rating
        })
      })
    } catch (err) {
      console.error('Failed to save puzzle result:', err)
    }
  }

  const fetchPuzzle = async () => {
    setLoading(true)
    setMessage('')
    setArrows([])
    setSolutionStep(0)
    
    try {
      const params = new URLSearchParams()
      if (selectedThemes.length > 0) {
        params.append('themes', selectedThemes.join(','))
      }
      params.append('difficulty', difficulty)
      
      const response = await fetch(`/api/puzzles?${params.toString()}`)
      const puzzle = await response.json()
      
      if (puzzle.error) {
        throw new Error(puzzle.error)
      }
      
      // Use the player color from the puzzle data
      // Determine player color from FEN if not provided
      const chess = new Chess(puzzle.fen)
      const playerColor = puzzle.playerColor || (chess.turn() === 'w' ? 'white' : 'black')
      
      // Start puzzle - player makes the first move
      startPuzzle(puzzle, puzzle.fen, puzzle.solution, playerColor)
      setMessage(`${playerColor === 'white' ? 'White' : 'Black'} to move. Find the best move!`)
      setMessageType('info')
      
    } catch (err) {
      console.error('Failed to fetch puzzle:', err)
      setMessage('Failed to load puzzle. Please try again.')
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  const handleHint = () => {
    if (puzzleSession.hintsUsed >= 3) {
      setMessage('No more hints available!')
      setMessageType('error')
      return
    }
    
    const nextMove = puzzleSession.solutionMoves[puzzleSession.currentMoveIndex]
    if (nextMove) {
      const from = nextMove.substring(0, 2)
      const to = nextMove.substring(2, 4)
      
      // Show hint arrow
      if (puzzleSession.hintsUsed === 0) {
        // First hint: highlight source square
        setArrows([{ from, to: from, brush: 'yellow' }])
        setMessage('The piece to move is highlighted')
      } else if (puzzleSession.hintsUsed === 1) {
        // Second hint: show partial arrow
        setArrows([{ from, to, brush: 'yellow' }])
        setMessage('Here is the move')
      } else {
        // Third hint: show full solution
        setArrows([{ from, to, brush: 'green' }])
        setMessage(`Move ${from} to ${to}`)
      }
      
      useHint()
    }
  }

  const handleShowSolution = () => {
    showSolution()
    revealSolutionStep(0)
  }

  const revealSolutionStep = (step) => {
    if (step >= puzzleSession.solutionMoves.length) {
      setMessage('End of solution')
      return
    }
    
    const move = puzzleSession.solutionMoves[step]
    const from = move.substring(0, 2)
    const to = move.substring(2, 4)
    
    setArrows([{ from, to, brush: 'green' }])
    setSolutionStep(step)
    setMessage(`Solution move ${step + 1}: ${from} → ${to}`)
  }

  const nextSolutionStep = () => {
    const nextStep = solutionStep + 1
    if (nextStep < puzzleSession.solutionMoves.length) {
      // Apply the current move to the board
      const move = puzzleSession.solutionMoves[solutionStep]
      const from = move.substring(0, 2)
      const to = move.substring(2, 4)
      const promotion = move.length > 4 ? move[4] : undefined
      
      const chess = new Chess(puzzleSession.currentFen)
      chess.move({ from, to, promotion })
      updateCurrentFen(chess.fen())
      
      revealSolutionStep(nextStep)
    }
  }

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const toggleTheme = (theme) => {
    setSelectedThemes(prev => 
      prev.includes(theme) 
        ? prev.filter(t => t !== theme)
        : [...prev, theme]
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Controls & Stats */}
        <div className="space-y-4">
          {/* Puzzle Settings */}
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader className="pb-3">
              <CardTitle className="text-[#f5f0e8] text-lg">Puzzle Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Difficulty */}
              <div>
                <label className="text-sm text-[#8b949e] mb-2 block">Difficulty</label>
                <Select value={difficulty} onValueChange={setDifficulty}>
                  <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#f5f0e8]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#161b22] border-[#30363d]">
                    {DIFFICULTIES.map(d => (
                      <SelectItem key={d.value} value={d.value} className="text-[#f5f0e8] focus:bg-[#30363d]">
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Themes */}
              <div>
                <label className="text-sm text-[#8b949e] mb-2 block">Themes (optional)</label>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                  {PUZZLE_THEMES.map(theme => (
                    <Badge
                      key={theme.value}
                      variant={selectedThemes.includes(theme.value) ? 'default' : 'outline'}
                      className={`cursor-pointer text-xs ${
                        selectedThemes.includes(theme.value)
                          ? 'bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]'
                          : 'border-[#30363d] text-[#8b949e] hover:text-[#f5f0e8]'
                      }`}
                      onClick={() => toggleTheme(theme.value)}
                    >
                      {theme.label}
                    </Badge>
                  ))}
                </div>
              </div>
              
              {/* New Puzzle Button */}
              <Button
                onClick={fetchPuzzle}
                disabled={loading}
                className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836] font-semibold"
              >
                {loading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...</>
                ) : (
                  <><Play className="mr-2 h-4 w-4" /> New Puzzle</>
                )}
              </Button>
            </CardContent>
          </Card>
          
          {/* Stats */}
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader className="pb-3">
              <CardTitle className="text-[#f5f0e8] text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#f0c040]" />
                Statistics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[#8b949e]">Rating</span>
                <span className="text-[#f0c040] font-bold text-xl">{puzzleSession.rating}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8b949e] flex items-center gap-1">
                  <Flame className="w-4 h-4 text-orange-500" /> Streak
                </span>
                <span className="text-[#f5f0e8] font-semibold">{puzzleSession.streak}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8b949e] flex items-center gap-1">
                  <Timer className="w-4 h-4" /> Time
                </span>
                <span className="text-[#f5f0e8] font-mono">
                  {formatTime(puzzleSession.status === 'playing' ? displayTime : puzzleSession.elapsedTime)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8b949e]">Today</span>
                <span className="text-[#f5f0e8]">{puzzleSession.todayPuzzlesSolved} puzzles</span>
              </div>
            </CardContent>
          </Card>
          
          {/* Hint & Solution */}
          {puzzleSession.status === 'playing' && (
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardContent className="pt-4 space-y-2">
                <Button
                  onClick={handleHint}
                  disabled={puzzleSession.hintsUsed >= 3}
                  variant="outline"
                  className="w-full border-[#30363d] text-[#f5f0e8] hover:bg-[#30363d]"
                >
                  <Lightbulb className="mr-2 h-4 w-4 text-yellow-500" />
                  Hint ({3 - puzzleSession.hintsUsed} left) <span className="text-xs text-[#8b949e] ml-1">-5 streak</span>
                </Button>
              </CardContent>
            </Card>
          )}
          
          {puzzleSession.status === 'failed' && !puzzleSession.showingSolution && (
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardContent className="pt-4 space-y-2">
                <Button
                  onClick={handleShowSolution}
                  variant="outline"
                  className="w-full border-[#30363d] text-[#f5f0e8] hover:bg-[#30363d]"
                >
                  <Eye className="mr-2 h-4 w-4" /> Show Solution
                </Button>
                <Button
                  onClick={fetchPuzzle}
                  className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  <RotateCcw className="mr-2 h-4 w-4" /> Try Another
                </Button>
              </CardContent>
            </Card>
          )}
          
          {puzzleSession.showingSolution && (
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardContent className="pt-4 space-y-2">
                <Button
                  onClick={nextSolutionStep}
                  disabled={solutionStep >= puzzleSession.solutionMoves.length - 1}
                  variant="outline"
                  className="w-full border-[#30363d] text-[#f5f0e8] hover:bg-[#30363d]"
                >
                  <ChevronRight className="mr-2 h-4 w-4" /> Next Move
                </Button>
                <Button
                  onClick={fetchPuzzle}
                  className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  <Play className="mr-2 h-4 w-4" /> New Puzzle
                </Button>
              </CardContent>
            </Card>
          )}
          
          {puzzleSession.status === 'success' && (
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardContent className="pt-4">
                <Button
                  onClick={fetchPuzzle}
                  className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  <Play className="mr-2 h-4 w-4" /> Next Puzzle
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Center Column - Board */}
        <div className="flex flex-col items-center">
          {/* Status Message */}
          {message && (
            <div className={`mb-4 px-4 py-2 rounded-lg flex items-center gap-2 ${
              messageType === 'success' ? 'bg-green-900/50 text-green-400' :
              messageType === 'error' ? 'bg-red-900/50 text-red-400' :
              'bg-[#161b22] text-[#f5f0e8]'
            }`}>
              {messageType === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {messageType === 'error' && <XCircle className="w-5 h-5" />}
              {message}
            </div>
          )}
          
          {/* Chess Board */}
          <div 
            ref={boardRef} 
            className="chess-board"
            style={{ width: '480px', height: '480px' }}
          />
          
          {/* Puzzle Info */}
          {puzzleSession.puzzle && (
            <div className="mt-4 text-center">
              <div className="flex flex-wrap justify-center gap-2 mb-2">
                {puzzleSession.puzzle.themes?.map(theme => (
                  <Badge key={theme} variant="outline" className="border-[#30363d] text-[#8b949e]">
                    {theme}
                  </Badge>
                ))}
              </div>
              <p className="text-[#8b949e] text-sm">
                Puzzle Rating: {puzzleSession.puzzle.rating}
                {puzzleSession.puzzle.gameUrl && (
                  <a 
                    href={puzzleSession.puzzle.gameUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 text-[#f0c040] hover:underline"
                  >
                    View Game
                  </a>
                )}
              </p>
            </div>
          )}
          
          {/* Stockfish Status */}
          <div className="mt-2 text-xs text-[#8b949e]">
            Stockfish: {stockfishReady ? (
              <span className="text-green-400">Ready</span>
            ) : (
              <span className="text-yellow-400">Loading...</span>
            )}
          </div>
        </div>
        
        {/* Right Column - Calendar */}
        <div>
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader className="pb-3">
              <CardTitle className="text-[#f5f0e8] text-lg">Daily Streak</CardTitle>
            </CardHeader>
            <CardContent>
              <StreakCalendar data={puzzleSession.dailyStreak} />
            </CardContent>
          </Card>
          
          {/* Quick Tips */}
          <Card className="bg-[#161b22] border-[#30363d] mt-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-[#f5f0e8] text-lg">Tips</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[#8b949e] space-y-2">
              <p>• Look for checks, captures, and threats first</p>
              <p>• Consider your opponent's best response</p>
              <p>• Hints cost 5 streak points each</p>
              <p>• Correct: +15 rating | Wrong: -10 rating</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
