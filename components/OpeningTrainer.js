'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useChessStore } from '@/store/useChessStore'
import { OPENING_REPERTOIRES, getLinesForColor, findLineById, parsePGNToLines } from '@/lib/chess/openingRepertoire'
import { calculateSM2, isDueForReview, getStaleItems, calculateMemoryScore } from '@/lib/chess/sm2'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import {
  BookOpen,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Upload,
  Trophy,
  Brain,
  Clock,
  Flame
} from 'lucide-react'

export default function OpeningTrainer() {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  const chessRef = useRef(new Chess())
  
  const [activeTab, setActiveTab] = useState('repertoire')
  const [selectedColor, setSelectedColor] = useState('white')
  const [selectedOpening, setSelectedOpening] = useState(null)
  const [selectedLine, setSelectedLine] = useState(null)
  
  // Training state
  const [training, setTraining] = useState(false)
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0)
  const [playerTurn, setPlayerTurn] = useState(true)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')
  const [lineComplete, setLineComplete] = useState(false)
  const [deviation, setDeviation] = useState(null)
  
  // Spaced repetition state
  const [lineProgress, setLineProgress] = useState({})
  const [dueLines, setDueLines] = useState([])
  const [staleLines, setStaleLines] = useState([])
  
  // Import state
  const [importPgn, setImportPgn] = useState('')
  const [importedLines, setImportedLines] = useState([])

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
    
    // Load saved progress from localStorage
    const saved = localStorage.getItem('opening-trainer-progress')
    if (saved) {
      setLineProgress(JSON.parse(saved))
    }
  }, [])

  // Calculate due/stale lines
  useEffect(() => {
    const allLines = [
      ...getLinesForColor('white'),
      ...getLinesForColor('black'),
      ...importedLines
    ]
    
    const linesWithProgress = allLines.map(line => ({
      ...line,
      progress: lineProgress[line.id] || null
    }))
    
    setDueLines(linesWithProgress.filter(l => isDueForReview(l.progress)))
    setStaleLines(getStaleItems(linesWithProgress.map(l => l.progress).filter(Boolean), 7))
  }, [lineProgress, importedLines])

  // Save progress to localStorage
  useEffect(() => {
    localStorage.setItem('opening-trainer-progress', JSON.stringify(lineProgress))
  }, [lineProgress])

  const updateBoardState = useCallback((fen, playerColor) => {
    if (!groundRef.current) return
    
    chessRef.current.load(fen)
    const turn = chessRef.current.turn() === 'w' ? 'white' : 'black'
    
    // Calculate legal moves
    const dests = new Map()
    const moves = chessRef.current.moves({ verbose: true })
    moves.forEach(move => {
      if (!dests.has(move.from)) dests.set(move.from, [])
      dests.get(move.from).push(move.to)
    })
    
    const canMove = turn === playerColor
    
    groundRef.current.set({
      fen,
      orientation: playerColor,
      turnColor: turn,
      movable: {
        free: false,
        color: canMove ? turn : undefined,
        dests: canMove ? dests : new Map(),
        showDests: true
      },
      check: chessRef.current.isCheck()
    })
  }, [])

  const handleMove = useCallback((orig, dest) => {
    if (!training || !selectedLine || !playerTurn) return
    
    const chess = chessRef.current
    const move = chess.move({ from: orig, to: dest, promotion: 'q' })
    
    if (!move) {
      updateBoardState(chess.fen(), selectedColor)
      return
    }
    
    // Check if move matches expected
    const expectedMoves = selectedLine.moves
    const expectedMove = expectedMoves[currentMoveIndex]
    const playedMove = orig + dest
    
    if (playedMove === expectedMove || playedMove === expectedMove?.substring(0, 4)) {
      // Correct!
      setMessage('Correct!')
      setMessageType('success')
      
      const nextIndex = currentMoveIndex + 1
      setCurrentMoveIndex(nextIndex)
      
      if (nextIndex >= expectedMoves.length) {
        // Line complete!
        setLineComplete(true)
        setMessage('Excellent! Line completed!')
        setTraining(false)
        
        // Update SM-2 progress
        updateLineProgress(selectedLine.id, 5) // Perfect recall
      } else {
        // Make opponent's move
        setPlayerTurn(false)
        setTimeout(() => makeOpponentMove(chess.fen(), nextIndex), 500)
      }
    } else {
      // Deviation!
      setDeviation({ played: move.san, expected: expectedMove })
      setMessage(`Deviation! Expected a different move.`)
      setMessageType('error')
      
      // Update SM-2 progress with lower quality
      updateLineProgress(selectedLine.id, 2)
      
      // Reset position
      setTimeout(() => {
        chess.undo()
        updateBoardState(chess.fen(), selectedColor)
        setDeviation(null)
        setMessage('Try again!')
        setMessageType('info')
      }, 1500)
    }
  }, [training, selectedLine, playerTurn, currentMoveIndex, selectedColor])

  const makeOpponentMove = useCallback((fen, moveIndex) => {
    if (!selectedLine) return
    
    const chess = new Chess(fen)
    const opponentMove = selectedLine.moves[moveIndex]
    
    if (opponentMove) {
      const from = opponentMove.substring(0, 2)
      const to = opponentMove.substring(2, 4)
      const promotion = opponentMove.length > 4 ? opponentMove[4] : undefined
      
      const move = chess.move({ from, to, promotion })
      if (move) {
        const nextIndex = moveIndex + 1
        setCurrentMoveIndex(nextIndex)
        updateBoardState(chess.fen(), selectedColor)
        
        if (nextIndex >= selectedLine.moves.length) {
          setLineComplete(true)
          setMessage('Line completed!')
          setMessageType('success')
          setTraining(false)
          updateLineProgress(selectedLine.id, 5)
        } else {
          setPlayerTurn(true)
          setMessage('Your turn')
          setMessageType('info')
        }
      }
    }
  }, [selectedLine, selectedColor])

  const updateLineProgress = (lineId, quality) => {
    setLineProgress(prev => {
      const current = prev[lineId] || {}
      const attempts = current.attempts || []
      attempts.push({ correct: quality >= 3, timestamp: Date.now() })
      
      const newProgress = calculateSM2(current, quality)
      newProgress.attempts = attempts.slice(-10) // Keep last 10
      newProgress.memoryScore = calculateMemoryScore(attempts)
      
      return { ...prev, [lineId]: newProgress }
    })
  }

  const startTraining = (line) => {
    setSelectedLine(line)
    setTraining(true)
    setCurrentMoveIndex(0)
    setLineComplete(false)
    setDeviation(null)
    setMessage('')
    
    // Determine player color from line
    const color = line.color || (line.moves[0]?.startsWith('e2') || line.moves[0]?.startsWith('d2') ? 'white' : 'black')
    setSelectedColor(color)
    
    // Reset board
    const chess = new Chess()
    chessRef.current = chess
    
    // If player is black, make white's first move
    if (color === 'black' && line.moves.length > 0) {
      const firstMove = line.moves[0]
      const from = firstMove.substring(0, 2)
      const to = firstMove.substring(2, 4)
      chess.move({ from, to })
      setCurrentMoveIndex(1)
      setPlayerTurn(true)
      updateBoardState(chess.fen(), color)
      setMessage('Your turn as Black')
    } else {
      updateBoardState(chess.fen(), color)
      setPlayerTurn(true)
      setMessage('Your turn as White')
    }
    setMessageType('info')
  }

  const resetTraining = () => {
    if (selectedLine) {
      startTraining(selectedLine)
    }
  }

  const handleImportPGN = () => {
    const lines = parsePGNToLines(importPgn)
    setImportedLines(prev => [...prev, ...lines])
    setImportPgn('')
  }

  const getMemoryScore = (lineId) => {
    return lineProgress[lineId]?.memoryScore || 0
  }

  const renderRepertoireList = (repertoire, colorName) => {
    return Object.entries(repertoire).map(([key, opening]) => (
      <Card key={key} className="bg-[#0d1117] border-[#30363d] mb-3">
        <CardHeader className="pb-2">
          <CardTitle className="text-[#f5f0e8] text-base flex items-center justify-between">
            <span>{opening.name}</span>
            <Badge variant="outline" className="border-[#30363d] text-[#8b949e]">
              {opening.eco}
            </Badge>
          </CardTitle>
          <p className="text-xs text-[#8b949e]">{opening.description}</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {opening.lines?.map(line => {
              const score = getMemoryScore(line.id)
              const progress = lineProgress[line.id]
              const isDue = isDueForReview(progress)
              
              return (
                <div 
                  key={line.id}
                  className="flex items-center justify-between p-2 rounded bg-[#161b22] hover:bg-[#1f2428] cursor-pointer"
                  onClick={() => startTraining({ ...line, color: colorName })}
                >
                  <div className="flex-1">
                    <span className="text-[#f5f0e8] text-sm">{line.name}</span>
                    {isDue && (
                      <Badge className="ml-2 bg-[#f0c040] text-[#0d1117] text-xs">Due</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16">
                      <Progress value={score} className="h-2" />
                    </div>
                    <span className="text-xs text-[#8b949e] w-8">{score}%</span>
                    <Play className="w-4 h-4 text-[#f0c040]" />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    ))
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Repertoire Selection */}
        <div className="lg:col-span-1">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full bg-[#0d1117] border border-[#30363d]">
              <TabsTrigger value="repertoire" className="flex-1 data-[state=active]:bg-[#30363d]">
                <BookOpen className="w-4 h-4 mr-1" /> Repertoire
              </TabsTrigger>
              <TabsTrigger value="due" className="flex-1 data-[state=active]:bg-[#30363d]">
                <Clock className="w-4 h-4 mr-1" /> Due
                {dueLines.length > 0 && (
                  <Badge className="ml-1 bg-[#f0c040] text-[#0d1117] text-xs">{dueLines.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="repertoire" className="mt-4">
              <Tabs defaultValue="white">
                <TabsList className="w-full bg-[#161b22] border border-[#30363d]">
                  <TabsTrigger value="white" className="flex-1">White</TabsTrigger>
                  <TabsTrigger value="black" className="flex-1">Black</TabsTrigger>
                </TabsList>
                
                <TabsContent value="white">
                  <ScrollArea className="h-[500px] mt-3">
                    {renderRepertoireList(OPENING_REPERTOIRES.white, 'white')}
                  </ScrollArea>
                </TabsContent>
                
                <TabsContent value="black">
                  <ScrollArea className="h-[500px] mt-3">
                    {renderRepertoireList(OPENING_REPERTOIRES.black, 'black')}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
              
              {/* Import Button */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full mt-4 border-[#30363d]">
                    <Upload className="w-4 h-4 mr-2" /> Import PGN Repertoire
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#161b22] border-[#30363d]">
                  <DialogHeader>
                    <DialogTitle className="text-[#f5f0e8]">Import Repertoire</DialogTitle>
                  </DialogHeader>
                  <Textarea
                    value={importPgn}
                    onChange={(e) => setImportPgn(e.target.value)}
                    placeholder="Paste PGN from ChessBase or Lichess Study..."
                    className="min-h-[200px] bg-[#0d1117] border-[#30363d] text-[#f5f0e8] font-mono text-sm"
                  />
                  <Button onClick={handleImportPGN} className="bg-[#f0c040] text-[#0d1117]">
                    Import Lines
                  </Button>
                </DialogContent>
              </Dialog>
              
              {/* Imported Lines */}
              {importedLines.length > 0 && (
                <Card className="mt-4 bg-[#0d1117] border-[#30363d]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-[#f5f0e8] text-sm">Imported Lines</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {importedLines.map(line => (
                      <div 
                        key={line.id}
                        className="flex items-center justify-between p-2 rounded bg-[#161b22] hover:bg-[#1f2428] cursor-pointer mb-1"
                        onClick={() => startTraining(line)}
                      >
                        <span className="text-[#f5f0e8] text-sm">{line.name}</span>
                        <Play className="w-4 h-4 text-[#f0c040]" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="due" className="mt-4">
              <ScrollArea className="h-[550px]">
                {dueLines.length === 0 ? (
                  <div className="text-center py-8 text-[#8b949e]">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-400" />
                    <p>All caught up! No lines due for review.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dueLines.map(line => (
                      <div 
                        key={line.id}
                        className="flex items-center justify-between p-3 rounded bg-[#0d1117] hover:bg-[#161b22] cursor-pointer"
                        onClick={() => startTraining(line)}
                      >
                        <div>
                          <span className="text-[#f5f0e8] text-sm block">{line.name}</span>
                          <span className="text-[#8b949e] text-xs">{line.openingName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#8b949e]">
                            {getMemoryScore(line.id)}%
                          </span>
                          <Play className="w-4 h-4 text-[#f0c040]" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Stale lines warning */}
                {staleLines.length > 0 && (
                  <div className="mt-4 p-3 bg-yellow-900/20 border border-yellow-500/30 rounded">
                    <div className="flex items-center gap-2 text-yellow-400 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      {staleLines.length} line(s) not practiced in 7+ days
                    </div>
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
        
        {/* Center/Right - Training Board */}
        <div className="lg:col-span-2">
          <Card className="bg-[#161b22] border-[#30363d]">
            <CardHeader>
              <CardTitle className="text-[#f5f0e8] flex items-center justify-between">
                <span>
                  {selectedLine ? (
                    <><Brain className="w-5 h-5 inline mr-2 text-[#f0c040]" /> {selectedLine.name}</>
                  ) : (
                    'Select a line to train'
                  )}
                </span>
                {training && (
                  <Button variant="ghost" size="sm" onClick={resetTraining}>
                    <RotateCcw className="w-4 h-4 mr-1" /> Reset
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center">
                {/* Message */}
                {message && (
                  <div className={`mb-4 px-4 py-2 rounded-lg flex items-center gap-2 ${
                    messageType === 'success' ? 'bg-green-900/50 text-green-400' :
                    messageType === 'error' ? 'bg-red-900/50 text-red-400' :
                    'bg-[#0d1117] text-[#f5f0e8]'
                  }`}>
                    {messageType === 'success' && <CheckCircle2 className="w-5 h-5" />}
                    {messageType === 'error' && <XCircle className="w-5 h-5" />}
                    {message}
                  </div>
                )}
                
                {/* Deviation Alert */}
                {deviation && (
                  <div className="mb-4 p-3 bg-red-900/30 border border-red-500 rounded w-full max-w-md">
                    <p className="text-red-400 text-sm">
                      You played: <strong>{deviation.played}</strong>
                    </p>
                    <p className="text-[#8b949e] text-sm">
                      Expected: <strong>{deviation.expected}</strong>
                    </p>
                  </div>
                )}
                
                {/* Chess Board */}
                <div 
                  ref={boardRef} 
                  className="chess-board"
                  style={{ width: '480px', height: '480px' }}
                />
                
                {/* Line Progress */}
                {selectedLine && (
                  <div className="mt-4 w-full max-w-md">
                    <div className="flex justify-between text-sm text-[#8b949e] mb-1">
                      <span>Progress</span>
                      <span>{currentMoveIndex} / {selectedLine.moves.length} moves</span>
                    </div>
                    <Progress 
                      value={(currentMoveIndex / selectedLine.moves.length) * 100} 
                      className="h-2"
                    />
                  </div>
                )}
                
                {/* Line Complete */}
                {lineComplete && (
                  <div className="mt-4 p-4 bg-green-900/30 border border-green-500 rounded text-center">
                    <Trophy className="w-8 h-8 text-[#f0c040] mx-auto mb-2" />
                    <p className="text-green-400">Line completed!</p>
                    <div className="flex gap-2 justify-center mt-3">
                      <Button onClick={resetTraining} variant="outline" className="border-[#30363d]">
                        <RotateCcw className="w-4 h-4 mr-1" /> Practice Again
                      </Button>
                      <Button onClick={() => {
                        setSelectedLine(null)
                        setTraining(false)
                        setLineComplete(false)
                      }} className="bg-[#f0c040] text-[#0d1117]">
                        Next Line
                      </Button>
                    </div>
                  </div>
                )}
                
                {/* Line Notes */}
                {selectedLine?.notes && (
                  <div className="mt-4 p-3 bg-[#0d1117] rounded w-full max-w-md">
                    <p className="text-[#8b949e] text-sm">
                      <strong className="text-[#f5f0e8]">Notes:</strong> {selectedLine.notes}
                    </p>
                  </div>
                )}
                
                {/* Instructions */}
                {!selectedLine && (
                  <div className="mt-8 text-center text-[#8b949e] max-w-md">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 text-[#30363d]" />
                    <p className="mb-2">Select an opening line from the repertoire to start training.</p>
                    <p className="text-sm">The board will play the opponent's moves automatically. Your goal is to recall and play the correct moves from the repertoire.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Stats Card */}
          <Card className="mt-4 bg-[#161b22] border-[#30363d]">
            <CardContent className="pt-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <Flame className="w-6 h-6 mx-auto mb-1 text-orange-500" />
                  <p className="text-2xl font-bold text-[#f5f0e8]">
                    {Object.values(lineProgress).filter(p => p.memoryScore >= 80).length}
                  </p>
                  <p className="text-xs text-[#8b949e]">Lines Mastered</p>
                </div>
                <div>
                  <Clock className="w-6 h-6 mx-auto mb-1 text-[#f0c040]" />
                  <p className="text-2xl font-bold text-[#f5f0e8]">{dueLines.length}</p>
                  <p className="text-xs text-[#8b949e]">Due for Review</p>
                </div>
                <div>
                  <Brain className="w-6 h-6 mx-auto mb-1 text-purple-400" />
                  <p className="text-2xl font-bold text-[#f5f0e8]">
                    {Object.keys(lineProgress).length}
                  </p>
                  <p className="text-xs text-[#8b949e]">Lines Practiced</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
