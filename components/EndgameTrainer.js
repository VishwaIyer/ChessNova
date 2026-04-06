'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useChessStore } from '@/store/useChessStore'
import { useStockfishEngine } from '@/lib/stockfish/useStockfishEngine'
import { ENDGAME_CATEGORIES, getAllCategories, getRandomPosition } from '@/lib/chess/endgameData'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Crown,
  Castle,
  Star,
  Target,
  Columns,
  Square,
  Triangle,
  Play,
  RotateCcw,
  Trophy,
  CheckCircle2,
  XCircle,
  Youtube,
  Loader2
} from 'lucide-react'

const CATEGORY_ICONS = {
  kpVsK: Crown,
  krVsK: Castle,
  kqVsK: Star,
  kbnVsK: Target,
  rookEndgames: Columns,
  pawnEndgames: Square,
  bishopEndgames: Triangle
}

export default function EndgameTrainer() {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  const chessRef = useRef(new Chess())
  
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [currentPosition, setCurrentPosition] = useState(null)
  const [gameActive, setGameActive] = useState(false)
  const [playerColor, setPlayerColor] = useState('white')
  const [moveCount, setMoveCount] = useState(0)
  const [result, setResult] = useState(null) // win, draw, loss
  const [showVideo, setShowVideo] = useState(false)
  
  // Progress tracking
  const [categoryProgress, setCategoryProgress] = useState({})
  const [techniqueScore, setTechniqueScore] = useState(null)
  
  const { isReady, thinking, getMove, setEngineStrength, newGame } = useStockfishEngine()

  // Load progress from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('endgame-progress')
    if (saved) {
      setCategoryProgress(JSON.parse(saved))
    }
    // Set engine to 1600 ELO for endgame training
    if (isReady) {
      setEngineStrength(1600)
    }
  }, [isReady, setEngineStrength])

  // Save progress to localStorage
  useEffect(() => {
    localStorage.setItem('endgame-progress', JSON.stringify(categoryProgress))
  }, [categoryProgress])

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
        events: {
          move: handleMove
        }
      })
    }
  }, [])

  const updateBoardState = useCallback((fen, color) => {
    if (!groundRef.current) return
    
    const chess = new Chess(fen)
    chessRef.current = chess
    const turn = chess.turn() === 'w' ? 'white' : 'black'
    
    // Calculate legal moves
    const dests = new Map()
    if (turn === color && gameActive) {
      const moves = chess.moves({ verbose: true })
      moves.forEach(move => {
        if (!dests.has(move.from)) dests.set(move.from, [])
        dests.get(move.from).push(move.to)
      })
    }
    
    groundRef.current.set({
      fen,
      orientation: color,
      turnColor: turn,
      movable: {
        free: false,
        color: turn === color ? turn : undefined,
        dests: turn === color ? dests : new Map(),
        showDests: true
      },
      check: chess.isCheck()
    })
  }, [gameActive])

  const handleMove = useCallback(async (orig, dest) => {
    if (!gameActive || !currentPosition) return
    
    const chess = chessRef.current
    const move = chess.move({ from: orig, to: dest, promotion: 'q' })
    
    if (!move) {
      updateBoardState(chess.fen(), playerColor)
      return
    }
    
    setMoveCount(prev => prev + 1)
    
    // Check for game end
    if (checkGameEnd(chess)) return
    
    // Engine's turn
    updateBoardState(chess.fen(), playerColor)
    
    if (isReady) {
      const engineMove = await getMove(chess.fen(), 1500)
      if (engineMove && gameActive) {
        const from = engineMove.substring(0, 2)
        const to = engineMove.substring(2, 4)
        const promotion = engineMove.length > 4 ? engineMove[4] : undefined
        
        chess.move({ from, to, promotion })
        setMoveCount(prev => prev + 1)
        
        if (!checkGameEnd(chess)) {
          updateBoardState(chess.fen(), playerColor)
        }
      }
    }
  }, [gameActive, currentPosition, playerColor, isReady, getMove, updateBoardState])

  const checkGameEnd = (chess) => {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'black' : 'white'
      const playerWon = winner === playerColor
      
      if (currentPosition.objective === 'win') {
        endGame(playerWon ? 'win' : 'loss')
      } else if (currentPosition.objective === 'defend') {
        endGame(playerWon ? 'loss' : 'win')
      } else {
        endGame(playerWon ? 'win' : 'loss')
      }
      return true
    }
    
    if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
      if (currentPosition.objective === 'draw') {
        endGame('win')
      } else if (currentPosition.objective === 'win') {
        endGame('loss')
      } else {
        endGame('draw')
      }
      return true
    }
    
    // 50 move rule approximation
    if (moveCount > 100) {
      endGame('draw')
      return true
    }
    
    return false
  }

  const endGame = (gameResult) => {
    setGameActive(false)
    setResult(gameResult)
    
    // Calculate technique score
    const optimal = currentPosition.optimalMoves || 20
    const efficiency = Math.max(0, 100 - Math.abs(moveCount - optimal) * 5)
    setTechniqueScore(gameResult === 'win' ? efficiency : 0)
    
    // Update progress
    setCategoryProgress(prev => {
      const cat = prev[selectedCategory] || { completed: 0, total: 0, avgScore: 0 }
      const newCompleted = cat.completed + (gameResult === 'win' ? 1 : 0)
      const newTotal = cat.total + 1
      const newAvgScore = Math.round(((cat.avgScore * cat.total) + (gameResult === 'win' ? efficiency : 0)) / newTotal)
      
      return {
        ...prev,
        [selectedCategory]: {
          completed: newCompleted,
          total: newTotal,
          avgScore: newAvgScore
        }
      }
    })
  }

  const startPosition = (position) => {
    setCurrentPosition(position)
    setGameActive(true)
    setMoveCount(0)
    setResult(null)
    setTechniqueScore(null)
    newGame()
    
    const chess = new Chess(position.fen)
    chessRef.current = chess
    
    // Determine player color based on objective
    // For 'win' - player plays the winning side
    // For 'draw'/'defend' - player plays the defending side
    const turn = chess.turn() === 'w' ? 'white' : 'black'
    const color = position.objective === 'win' ? turn : (turn === 'white' ? 'black' : 'white')
    setPlayerColor(color)
    
    updateBoardState(position.fen, color)
    
    // If it's engine's turn first, make engine move
    if (turn !== color && isReady) {
      setTimeout(async () => {
        const engineMove = await getMove(position.fen, 1500)
        if (engineMove) {
          const from = engineMove.substring(0, 2)
          const to = engineMove.substring(2, 4)
          const promotion = engineMove.length > 4 ? engineMove[4] : undefined
          
          chess.move({ from, to, promotion })
          setMoveCount(1)
          updateBoardState(chess.fen(), color)
        }
      }, 500)
    }
  }

  const resetPosition = () => {
    if (currentPosition) {
      startPosition(currentPosition)
    }
  }

  const categories = getAllCategories()

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Category Selection */}
        <Card className="bg-[#161b22] border-[#30363d]">
          <CardHeader>
            <CardTitle className="text-[#f5f0e8]">Endgame Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {categories.map(category => {
                  const Icon = CATEGORY_ICONS[category.id] || Target
                  const progress = categoryProgress[category.id] || { completed: 0, total: 0, avgScore: 0 }
                  const isSelected = selectedCategory === category.id
                  
                  return (
                    <div
                      key={category.id}
                      onClick={() => {
                        setSelectedCategory(category.id)
                        setCurrentPosition(null)
                        setGameActive(false)
                      }}
                      className={`p-3 rounded cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#f0c040]/20 border border-[#f0c040]' : 'bg-[#0d1117] hover:bg-[#1f2428]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-5 h-5 ${isSelected ? 'text-[#f0c040]' : 'text-[#8b949e]'}`} />
                          <span className="text-[#f5f0e8] font-medium">{category.name}</span>
                        </div>
                        <Badge variant="outline" className="border-[#30363d] text-[#8b949e]">
                          {category.positions.length}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#8b949e] mt-1">{category.description}</p>
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-[#8b949e] mb-1">
                          <span>Progress</span>
                          <span>{progress.completed}/{progress.total}</span>
                        </div>
                        <Progress value={progress.total > 0 ? (progress.completed / progress.total) * 100 : 0} className="h-1" />
                      </div>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Center/Right - Training Area */}
        <div className="lg:col-span-2">
          {selectedCategory ? (
            <>
              {/* Position List or Active Game */}
              {!currentPosition ? (
                <Card className="bg-[#161b22] border-[#30363d]">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-[#f5f0e8]">
                      {ENDGAME_CATEGORIES[selectedCategory]?.name} Positions
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowVideo(!showVideo)}
                      className="border-[#30363d]"
                    >
                      <Youtube className="w-4 h-4 mr-1 text-red-500" />
                      {showVideo ? 'Hide' : 'Watch'} Lesson
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {showVideo && ENDGAME_CATEGORIES[selectedCategory]?.videoUrl && (
                      <div className="mb-4 aspect-video">
                        <iframe
                          src={ENDGAME_CATEGORIES[selectedCategory].videoUrl}
                          title="Video lesson"
                          className="w-full h-full rounded"
                          allowFullScreen
                        />
                      </div>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {ENDGAME_CATEGORIES[selectedCategory]?.positions.map(position => (
                        <div
                          key={position.id}
                          className="p-3 bg-[#0d1117] rounded border border-[#30363d] hover:border-[#f0c040] cursor-pointer transition-colors"
                          onClick={() => startPosition(position)}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Badge className={`${
                              position.objective === 'win' ? 'bg-green-900 text-green-400' :
                              position.objective === 'draw' ? 'bg-yellow-900 text-yellow-400' :
                              'bg-red-900 text-red-400'
                            }`}>
                              {position.objective.toUpperCase()}
                            </Badge>
                            <span className="text-xs text-[#8b949e]">{position.optimalMoves} moves</span>
                          </div>
                          <p className="text-[#f5f0e8] text-sm">{position.description}</p>
                          <div className="flex items-center justify-end mt-2">
                            <Play className="w-4 h-4 text-[#f0c040]" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* Active Game */
                <Card className="bg-[#161b22] border-[#30363d]">
                  <CardHeader>
                    <CardTitle className="text-[#f5f0e8] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge className={`${
                          currentPosition.objective === 'win' ? 'bg-green-900 text-green-400' :
                          currentPosition.objective === 'draw' ? 'bg-yellow-900 text-yellow-400' :
                          'bg-red-900 text-red-400'
                        }`}>
                          {currentPosition.objective.toUpperCase()}
                        </Badge>
                        <span>{currentPosition.description}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={resetPosition}>
                        <RotateCcw className="w-4 h-4 mr-1" /> Reset
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col items-center">
                      {/* Status */}
                      {result ? (
                        <div className={`mb-4 px-4 py-2 rounded-lg flex items-center gap-2 ${
                          result === 'win' ? 'bg-green-900/50 text-green-400' :
                          result === 'loss' ? 'bg-red-900/50 text-red-400' :
                          'bg-yellow-900/50 text-yellow-400'
                        }`}>
                          {result === 'win' && <Trophy className="w-5 h-5" />}
                          {result === 'loss' && <XCircle className="w-5 h-5" />}
                          {result === 'draw' && <CheckCircle2 className="w-5 h-5" />}
                          {result === 'win' ? 'Success!' : result === 'loss' ? 'Failed' : 'Draw'}
                        </div>
                      ) : thinking ? (
                        <div className="mb-4 px-4 py-2 bg-[#0d1117] rounded-lg flex items-center gap-2 text-[#8b949e]">
                          <Loader2 className="w-4 h-4 animate-spin" /> Engine thinking...
                        </div>
                      ) : (
                        <div className="mb-4 px-4 py-2 bg-[#0d1117] rounded-lg text-[#f5f0e8]">
                          Your turn as {playerColor}
                        </div>
                      )}
                      
                      {/* Board */}
                      <div
                        ref={boardRef}
                        className="chess-board"
                        style={{ width: '400px', height: '400px' }}
                      />
                      
                      {/* Stats */}
                      <div className="mt-4 flex gap-6 text-sm">
                        <div className="text-[#8b949e]">
                          Moves: <span className="text-[#f5f0e8] font-bold">{moveCount}</span>
                        </div>
                        <div className="text-[#8b949e]">
                          Optimal: <span className="text-[#f0c040]">{currentPosition.optimalMoves}</span>
                        </div>
                        {techniqueScore !== null && (
                          <div className="text-[#8b949e]">
                            Technique: <span className={`font-bold ${
                              techniqueScore >= 80 ? 'text-green-400' :
                              techniqueScore >= 50 ? 'text-yellow-400' : 'text-red-400'
                            }`}>{techniqueScore}%</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Result Actions */}
                      {result && (
                        <div className="mt-4 flex gap-3">
                          <Button onClick={resetPosition} variant="outline" className="border-[#30363d]">
                            <RotateCcw className="w-4 h-4 mr-1" /> Try Again
                          </Button>
                          <Button
                            onClick={() => {
                              setCurrentPosition(null)
                              setGameActive(false)
                            }}
                            className="bg-[#f0c040] text-[#0d1117]"
                          >
                            Choose Another
                          </Button>
                        </div>
                      )}
                      
                      {/* Engine Status */}
                      <div className="mt-2 text-xs text-[#8b949e]">
                        Stockfish: {isReady ? (
                          <span className="text-green-400">Ready (ELO 1600)</span>
                        ) : (
                          <span className="text-yellow-400">Loading...</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardContent className="py-12 text-center">
                <Trophy className="w-16 h-16 mx-auto mb-4 text-[#30363d]" />
                <p className="text-[#8b949e] mb-2">Select an endgame category to start training</p>
                <p className="text-[#f5f0e8]">50 essential endgame positions to master</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
