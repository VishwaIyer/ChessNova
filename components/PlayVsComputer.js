'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useChessStore } from '@/store/useChessStore'
import { useStockfishEngine } from '@/lib/stockfish/useStockfishEngine'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Play,
  Square,
  RotateCcw,
  Flag,
  Clock,
  Trophy,
  XCircle,
  Minus,
  Loader2,
  Swords,
  BarChart3
} from 'lucide-react'

const ELO_LEVELS = [
  { value: '1000', label: 'Beginner (1000)' },
  { value: '1300', label: 'Casual (1300)' },
  { value: '1600', label: 'Club (1600)' },
  { value: '1900', label: 'Advanced (1900)' },
  { value: '2200', label: 'Expert (2200)' }
]

const TIME_CONTROLS = [
  { value: '300000', label: 'Blitz 5+0', time: 300000, increment: 0 },
  { value: '600000', label: 'Rapid 10+0', time: 600000, increment: 0 }
]

export default function PlayVsComputer({ initialFen, onGameComplete }) {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  const chessRef = useRef(new Chess())
  const timerRef = useRef(null)
  
  const [elo, setElo] = useState('1600')
  const [timeControl, setTimeControl] = useState('300000')
  const [playerColor, setPlayerColor] = useState('white')
  const [gameActive, setGameActive] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  
  const [whiteTime, setWhiteTime] = useState(300000)
  const [blackTime, setBlackTime] = useState(300000)
  const [currentTurn, setCurrentTurn] = useState('white')
  
  const [moveHistory, setMoveHistory] = useState([])
  const [result, setResult] = useState(null) // white, black, draw
  const [resultReason, setResultReason] = useState('')
  
  const { setActiveGame } = useChessStore()
  const { isReady, thinking, getMove, setEngineStrength, newGame } = useStockfishEngine()

  // Initialize board
  useEffect(() => {
    if (boardRef.current && !groundRef.current) {
      groundRef.current = Chessground(boardRef.current, {
        fen: initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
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
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // Timer effect
  useEffect(() => {
    if (gameActive && gameStarted) {
      timerRef.current = setInterval(() => {
        if (currentTurn === 'white') {
          setWhiteTime(prev => {
            if (prev <= 0) {
              endGame('black', 'timeout')
              return 0
            }
            return prev - 100
          })
        } else {
          setBlackTime(prev => {
            if (prev <= 0) {
              endGame('white', 'timeout')
              return 0
            }
            return prev - 100
          })
        }
      }, 100)
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [gameActive, gameStarted, currentTurn])

  const updateBoardState = useCallback((fen, color) => {
    if (!groundRef.current) return
    
    const chess = new Chess(fen)
    chessRef.current = chess
    const turn = chess.turn() === 'w' ? 'white' : 'black'
    setCurrentTurn(turn)
    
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
    if (!gameActive) return
    
    const chess = chessRef.current
    const move = chess.move({ from: orig, to: dest, promotion: 'q' })
    
    if (!move) {
      updateBoardState(chess.fen(), playerColor)
      return
    }
    
    setMoveHistory(prev => [...prev, move])
    setActiveGame({ fen: chess.fen(), pgn: chess.pgn() })
    
    // Check for game end
    if (checkGameEnd(chess)) return
    
    // Engine's turn
    updateBoardState(chess.fen(), playerColor)
    
    if (isReady) {
      const engineMove = await getMove(chess.fen(), 2000)
      if (engineMove && gameActive) {
        const from = engineMove.substring(0, 2)
        const to = engineMove.substring(2, 4)
        const promotion = engineMove.length > 4 ? engineMove[4] : undefined
        
        const engineMoveObj = chess.move({ from, to, promotion })
        if (engineMoveObj) {
          setMoveHistory(prev => [...prev, engineMoveObj])
          setActiveGame({ fen: chess.fen(), pgn: chess.pgn() })
          
          if (!checkGameEnd(chess)) {
            updateBoardState(chess.fen(), playerColor)
          }
        }
      }
    }
  }, [gameActive, playerColor, isReady, getMove, updateBoardState, setActiveGame])

  const checkGameEnd = (chess) => {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'black' : 'white'
      endGame(winner, 'checkmate')
      return true
    }
    
    if (chess.isDraw()) {
      endGame(null, 'draw')
      return true
    }
    
    if (chess.isStalemate()) {
      endGame(null, 'stalemate')
      return true
    }
    
    if (chess.isThreefoldRepetition()) {
      endGame(null, 'repetition')
      return true
    }
    
    if (chess.isInsufficientMaterial()) {
      endGame(null, 'insufficient')
      return true
    }
    
    return false
  }

  const endGame = (winner, reason) => {
    setGameActive(false)
    setResult(winner)
    setResultReason(reason)
    
    if (timerRef.current) clearInterval(timerRef.current)
    
    // Store final game state
    const chess = chessRef.current
    setActiveGame({ fen: chess.fen(), pgn: chess.pgn() })
    
    if (onGameComplete) {
      onGameComplete({
        result: winner,
        reason,
        pgn: chess.pgn(),
        moves: moveHistory
      })
    }
  }

  const startGame = () => {
    const tc = TIME_CONTROLS.find(t => t.value === timeControl)
    setWhiteTime(tc?.time || 300000)
    setBlackTime(tc?.time || 300000)
    setMoveHistory([])
    setResult(null)
    setResultReason('')
    setGameActive(true)
    setGameStarted(true)
    newGame()
    setEngineStrength(parseInt(elo))
    
    const startFen = initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const chess = new Chess(startFen)
    chessRef.current = chess
    
    updateBoardState(startFen, playerColor)
    
    // If engine plays first (player is black)
    if (playerColor === 'black' && isReady) {
      setTimeout(async () => {
        const engineMove = await getMove(startFen, 2000)
        if (engineMove) {
          const from = engineMove.substring(0, 2)
          const to = engineMove.substring(2, 4)
          const promotion = engineMove.length > 4 ? engineMove[4] : undefined
          
          const move = chess.move({ from, to, promotion })
          if (move) {
            setMoveHistory([move])
            setActiveGame({ fen: chess.fen(), pgn: chess.pgn() })
            updateBoardState(chess.fen(), playerColor)
          }
        }
      }, 500)
    }
  }

  const resignGame = () => {
    const winner = playerColor === 'white' ? 'black' : 'white'
    endGame(winner, 'resignation')
  }

  const resetGame = () => {
    setGameActive(false)
    setGameStarted(false)
    setResult(null)
    setMoveHistory([])
    if (timerRef.current) clearInterval(timerRef.current)
    
    const startFen = initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const chess = new Chess(startFen)
    chessRef.current = chess
    updateBoardState(startFen, playerColor)
  }

  const formatTime = (ms) => {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const getResultDisplay = () => {
    if (!result && resultReason === 'draw') return 'Draw'
    if (result === playerColor) return 'You Win!'
    return 'You Lose'
  }

  const openGameReview = () => {
    // This would trigger navigation to Review tab with the game loaded
    // For now, we'll just log the PGN
    console.log('Game PGN:', chessRef.current.pgn())
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Settings */}
        <Card className="bg-[#161b22] border-[#30363d]">
          <CardHeader>
            <CardTitle className="text-[#f5f0e8] flex items-center gap-2">
              <Swords className="w-5 h-5 text-[#f0c040]" />
              Game Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* ELO Selection */}
            <div>
              <label className="text-sm text-[#8b949e] mb-2 block">Engine Strength</label>
              <Select value={elo} onValueChange={setElo} disabled={gameStarted}>
                <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#f5f0e8]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#161b22] border-[#30363d]">
                  {ELO_LEVELS.map(level => (
                    <SelectItem key={level.value} value={level.value} className="text-[#f5f0e8] focus:bg-[#30363d]">
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Time Control */}
            <div>
              <label className="text-sm text-[#8b949e] mb-2 block">Time Control</label>
              <Select value={timeControl} onValueChange={setTimeControl} disabled={gameStarted}>
                <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#f5f0e8]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#161b22] border-[#30363d]">
                  {TIME_CONTROLS.map(tc => (
                    <SelectItem key={tc.value} value={tc.value} className="text-[#f5f0e8] focus:bg-[#30363d]">
                      {tc.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Color Selection */}
            <div>
              <label className="text-sm text-[#8b949e] mb-2 block">Play as</label>
              <div className="flex gap-2">
                <Button
                  variant={playerColor === 'white' ? 'default' : 'outline'}
                  onClick={() => !gameStarted && setPlayerColor('white')}
                  disabled={gameStarted}
                  className={playerColor === 'white' ? 'bg-[#f5f0e8] text-[#0d1117]' : 'border-[#30363d]'}
                >
                  <Square className="w-4 h-4 mr-1 fill-white" /> White
                </Button>
                <Button
                  variant={playerColor === 'black' ? 'default' : 'outline'}
                  onClick={() => !gameStarted && setPlayerColor('black')}
                  disabled={gameStarted}
                  className={playerColor === 'black' ? 'bg-[#0d1117] text-[#f5f0e8] border-[#f5f0e8]' : 'border-[#30363d]'}
                >
                  <Square className="w-4 h-4 mr-1 fill-black" /> Black
                </Button>
              </div>
            </div>
            
            {/* Start/Reset Buttons */}
            <div className="pt-4 space-y-2">
              {!gameStarted ? (
                <Button
                  onClick={startGame}
                  disabled={!isReady}
                  className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Game
                </Button>
              ) : (
                <>
                  {gameActive && (
                    <Button
                      onClick={resignGame}
                      variant="outline"
                      className="w-full border-red-500 text-red-400 hover:bg-red-900/30"
                    >
                      <Flag className="w-4 h-4 mr-2" />
                      Resign
                    </Button>
                  )}
                  <Button
                    onClick={resetGame}
                    variant="outline"
                    className="w-full border-[#30363d]"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    New Game
                  </Button>
                </>
              )}
            </div>
            
            {/* Engine Status */}
            <div className="text-xs text-[#8b949e] pt-2">
              Stockfish: {isReady ? (
                <span className="text-green-400">Ready (ELO {elo})</span>
              ) : (
                <span className="text-yellow-400">Loading...</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Center Column - Board */}
        <div className="flex flex-col items-center">
          {/* Opponent Clock */}
          <div className={`mb-2 px-4 py-2 rounded ${
            currentTurn !== playerColor && gameActive ? 'bg-[#f0c040] text-[#0d1117]' : 'bg-[#0d1117] text-[#f5f0e8]'
          }`}>
            <Clock className="w-4 h-4 inline mr-2" />
            {formatTime(playerColor === 'white' ? blackTime : whiteTime)}
          </div>
          
          {/* Result Display */}
          {result !== null || resultReason === 'draw' ? (
            <div className={`mb-4 px-6 py-3 rounded-lg flex items-center gap-2 ${
              result === playerColor ? 'bg-green-900/50 text-green-400' :
              result === null ? 'bg-yellow-900/50 text-yellow-400' :
              'bg-red-900/50 text-red-400'
            }`}>
              {result === playerColor && <Trophy className="w-6 h-6" />}
              {result === null && <Minus className="w-6 h-6" />}
              {result && result !== playerColor && <XCircle className="w-6 h-6" />}
              <div>
                <div className="font-bold">{getResultDisplay()}</div>
                <div className="text-xs opacity-80">
                  {resultReason === 'checkmate' && 'by checkmate'}
                  {resultReason === 'timeout' && 'on time'}
                  {resultReason === 'resignation' && 'by resignation'}
                  {resultReason === 'stalemate' && 'by stalemate'}
                  {resultReason === 'repetition' && 'by repetition'}
                  {resultReason === 'insufficient' && 'insufficient material'}
                  {resultReason === 'draw' && 'by agreement'}
                </div>
              </div>
            </div>
          ) : thinking ? (
            <div className="mb-4 px-4 py-2 bg-[#161b22] rounded-lg flex items-center gap-2 text-[#8b949e]">
              <Loader2 className="w-4 h-4 animate-spin" /> Engine thinking...
            </div>
          ) : null}
          
          {/* Chess Board */}
          <div
            ref={boardRef}
            className="chess-board"
            style={{ width: '450px', height: '450px' }}
          />
          
          {/* Player Clock */}
          <div className={`mt-2 px-4 py-2 rounded ${
            currentTurn === playerColor && gameActive ? 'bg-[#f0c040] text-[#0d1117]' : 'bg-[#0d1117] text-[#f5f0e8]'
          }`}>
            <Clock className="w-4 h-4 inline mr-2" />
            {formatTime(playerColor === 'white' ? whiteTime : blackTime)}
          </div>
          
          {/* Post-game Review Button */}
          {(result !== null || resultReason) && (
            <Button
              onClick={openGameReview}
              className="mt-4 bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Review Game
            </Button>
          )}
        </div>

        {/* Right Column - Move List */}
        <Card className="bg-[#161b22] border-[#30363d]">
          <CardHeader>
            <CardTitle className="text-[#f5f0e8]">Move History</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {moveHistory.length === 0 ? (
                <p className="text-[#8b949e] text-center py-8">
                  {gameStarted ? 'Waiting for first move...' : 'Start a game to see moves'}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-1 text-sm">
                  {moveHistory.map((move, index) => {
                    const isWhite = index % 2 === 0
                    const moveNum = Math.floor(index / 2) + 1
                    
                    return (
                      <div
                        key={index}
                        className="px-2 py-1 bg-[#0d1117] rounded text-[#f5f0e8]"
                      >
                        {isWhite && <span className="text-[#8b949e] mr-1">{moveNum}.</span>}
                        {move.san}
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
            
            {/* Initial Position Info */}
            {initialFen && initialFen !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' && (
              <div className="mt-4 p-2 bg-[#0d1117] rounded text-xs text-[#8b949e]">
                Starting from custom position
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
