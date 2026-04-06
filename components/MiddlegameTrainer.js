'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from 'chessground'
import { useChessStore } from '@/store/useChessStore'
import { MIDDLEGAME_THEMES, getAllThemes, getRandomPosition } from '@/lib/chess/middlegameData'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import {
  Grid3X3,
  Zap,
  Target,
  Flag,
  Shield,
  TrendingUp,
  Repeat,
  Home,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Brain,
  Calculator
} from 'lucide-react'

const THEME_ICONS = {
  pawnStructure: Grid3X3,
  pieceActivity: Zap,
  weakSquares: Target,
  outpost: Flag,
  kingSafety: Shield,
  initiative: TrendingUp,
  exchangeSacrifice: Repeat,
  fortress: Home
}

export default function MiddlegameTrainer() {
  const boardRef = useRef(null)
  const groundRef = useRef(null)
  
  const [activeMode, setActiveMode] = useState('drill') // drill, calculation
  const [selectedTheme, setSelectedTheme] = useState(null)
  const [currentPosition, setCurrentPosition] = useState(null)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showResult, setShowResult] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  
  // Calculation trainer state
  const [candidateMoves, setCandidateMoves] = useState('')
  const [calculationDepth, setCalculationDepth] = useState(3)
  const [showCalculation, setShowCalculation] = useState(false)
  
  // Progress tracking
  const [themeProgress, setThemeProgress] = useState({})
  
  // Load progress from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('middlegame-progress')
    if (saved) {
      setThemeProgress(JSON.parse(saved))
    }
  }, [])

  // Save progress to localStorage
  useEffect(() => {
    localStorage.setItem('middlegame-progress', JSON.stringify(themeProgress))
  }, [themeProgress])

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

  // Update board when position changes
  useEffect(() => {
    if (groundRef.current && currentPosition) {
      const chess = new Chess(currentPosition.fen)
      groundRef.current.set({
        fen: currentPosition.fen,
        orientation: chess.turn() === 'w' ? 'white' : 'black'
      })
    }
  }, [currentPosition])

  const startDrill = (themeId) => {
    setSelectedTheme(themeId)
    const position = getRandomPosition(themeId)
    setCurrentPosition(position)
    setSelectedAnswer(null)
    setShowResult(false)
  }

  const selectAnswer = (optionId) => {
    if (showResult) return
    setSelectedAnswer(optionId)
  }

  const submitAnswer = () => {
    if (!selectedAnswer || !currentPosition) return
    
    const correct = currentPosition.options.find(o => o.id === selectedAnswer)?.correct
    setIsCorrect(correct)
    setShowResult(true)
    
    // Update progress
    setThemeProgress(prev => {
      const theme = prev[selectedTheme] || { attempts: [], correct: 0, total: 0 }
      const newAttempts = [...(theme.attempts || []), {
        correct,
        timestamp: Date.now(),
        positionId: currentPosition.id
      }].slice(-20) // Keep last 20
      
      return {
        ...prev,
        [selectedTheme]: {
          attempts: newAttempts,
          correct: theme.correct + (correct ? 1 : 0),
          total: theme.total + 1
        }
      }
    })
  }

  const nextPosition = () => {
    if (selectedTheme) {
      startDrill(selectedTheme)
    }
  }

  const getAccuracy = (themeId) => {
    const progress = themeProgress[themeId]
    if (!progress || progress.total === 0) return 0
    return Math.round((progress.correct / progress.total) * 100)
  }

  const getAccuracyTrend = (themeId) => {
    const progress = themeProgress[themeId]
    if (!progress?.attempts?.length) return []
    
    // Calculate rolling accuracy over last 10 attempts
    const data = []
    const attempts = progress.attempts
    
    for (let i = 0; i < attempts.length; i++) {
      const slice = attempts.slice(Math.max(0, i - 4), i + 1)
      const correct = slice.filter(a => a.correct).length
      data.push({
        attempt: i + 1,
        accuracy: Math.round((correct / slice.length) * 100)
      })
    }
    
    return data
  }

  const submitCalculation = () => {
    setShowCalculation(true)
  }

  const themes = getAllThemes()

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <Tabs value={activeMode} onValueChange={setActiveMode} className="mb-6">
        <TabsList className="bg-[#0d1117] border border-[#30363d]">
          <TabsTrigger value="drill" className="data-[state=active]:bg-[#30363d]">
            <Brain className="w-4 h-4 mr-2" /> Strategy Drill
          </TabsTrigger>
          <TabsTrigger value="calculation" className="data-[state=active]:bg-[#30363d]">
            <Calculator className="w-4 h-4 mr-2" /> Calculation Trainer
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Theme Selection */}
        <Card className="bg-[#161b22] border-[#30363d]">
          <CardHeader>
            <CardTitle className="text-[#f5f0e8]">Strategy Themes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {themes.map(theme => {
              const Icon = THEME_ICONS[theme.id] || Target
              const accuracy = getAccuracy(theme.id)
              const isSelected = selectedTheme === theme.id
              
              return (
                <div
                  key={theme.id}
                  onClick={() => startDrill(theme.id)}
                  className={`p-3 rounded cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#f0c040]/20 border border-[#f0c040]' : 'bg-[#0d1117] hover:bg-[#1f2428]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${isSelected ? 'text-[#f0c040]' : 'text-[#8b949e]'}`} />
                      <span className="text-[#f5f0e8] text-sm">{theme.name}</span>
                    </div>
                    <Badge variant="outline" className={`border-[#30363d] ${
                      accuracy >= 70 ? 'text-green-400' : accuracy >= 50 ? 'text-yellow-400' : 'text-[#8b949e]'
                    }`}>
                      {accuracy}%
                    </Badge>
                  </div>
                  <p className="text-xs text-[#8b949e] mt-1">{theme.description}</p>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Center Column - Drill/Calculation */}
        <div className="lg:col-span-2">
          {activeMode === 'drill' ? (
            currentPosition ? (
              <Card className="bg-[#161b22] border-[#30363d]">
                <CardHeader>
                  <CardTitle className="text-[#f5f0e8] flex items-center justify-between">
                    <span>{currentPosition.theme}</span>
                    <Button variant="ghost" size="sm" onClick={nextPosition}>
                      <RotateCcw className="w-4 h-4 mr-1" /> New Position
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col lg:flex-row gap-6">
                    {/* Board */}
                    <div
                      ref={boardRef}
                      className="chess-board"
                      style={{ width: '350px', height: '350px' }}
                    />
                    
                    {/* Question & Options */}
                    <div className="flex-1">
                      <p className="text-[#f5f0e8] mb-4">{currentPosition.question}</p>
                      
                      <div className="space-y-2">
                        {currentPosition.options.map(option => {
                          const isSelected = selectedAnswer === option.id
                          const isCorrectAnswer = option.correct
                          
                          let className = 'p-3 rounded border cursor-pointer transition-colors '
                          
                          if (showResult) {
                            if (isCorrectAnswer) {
                              className += 'bg-green-900/30 border-green-500 text-green-400'
                            } else if (isSelected && !isCorrectAnswer) {
                              className += 'bg-red-900/30 border-red-500 text-red-400'
                            } else {
                              className += 'bg-[#0d1117] border-[#30363d] text-[#8b949e]'
                            }
                          } else {
                            className += isSelected
                              ? 'bg-[#f0c040]/20 border-[#f0c040] text-[#f5f0e8]'
                              : 'bg-[#0d1117] border-[#30363d] text-[#f5f0e8] hover:border-[#8b949e]'
                          }
                          
                          return (
                            <div
                              key={option.id}
                              onClick={() => selectAnswer(option.id)}
                              className={className}
                            >
                              <span className="font-bold mr-2">{option.id.toUpperCase()}.</span>
                              {option.text}
                              {showResult && isCorrectAnswer && (
                                <CheckCircle2 className="w-4 h-4 inline ml-2" />
                              )}
                              {showResult && isSelected && !isCorrectAnswer && (
                                <XCircle className="w-4 h-4 inline ml-2" />
                              )}
                            </div>
                          )
                        })}
                      </div>
                      
                      {!showResult ? (
                        <Button
                          onClick={submitAnswer}
                          disabled={!selectedAnswer}
                          className="mt-4 bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                        >
                          Submit Answer
                        </Button>
                      ) : (
                        <div className="mt-4">
                          <div className={`p-3 rounded mb-4 ${
                            isCorrect ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                          }`}>
                            {isCorrect ? 'Correct!' : 'Incorrect'}
                          </div>
                          <p className="text-[#8b949e] text-sm mb-4">
                            {currentPosition.explanation}
                          </p>
                          <Button
                            onClick={nextPosition}
                            className="bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                          >
                            Next Position
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-[#161b22] border-[#30363d]">
                <CardContent className="py-12 text-center">
                  <Brain className="w-16 h-16 mx-auto mb-4 text-[#30363d]" />
                  <p className="text-[#8b949e] mb-2">Select a strategy theme to start drilling</p>
                  <p className="text-[#f5f0e8]">8 themes covering essential middlegame concepts</p>
                </CardContent>
              </Card>
            )
          ) : (
            /* Calculation Trainer */
            <Card className="bg-[#161b22] border-[#30363d]">
              <CardHeader>
                <CardTitle className="text-[#f5f0e8]">Calculation Trainer</CardTitle>
              </CardHeader>
              <CardContent>
                {currentPosition ? (
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div
                      ref={boardRef}
                      className="chess-board"
                      style={{ width: '350px', height: '350px' }}
                    />
                    
                    <div className="flex-1">
                      <p className="text-[#f5f0e8] mb-4">Calculate {calculationDepth} moves deep before playing.</p>
                      
                      <div className="mb-4">
                        <label className="text-[#8b949e] text-sm">Depth (moves)</label>
                        <div className="flex gap-2 mt-1">
                          {[2, 3, 4, 5].map(d => (
                            <Button
                              key={d}
                              size="sm"
                              variant={calculationDepth === d ? 'default' : 'outline'}
                              onClick={() => setCalculationDepth(d)}
                              className={calculationDepth === d ? 'bg-[#f0c040] text-[#0d1117]' : 'border-[#30363d]'}
                            >
                              {d}
                            </Button>
                          ))}
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <label className="text-[#8b949e] text-sm">Your candidate moves (e.g., e4, Nf3, Bc4)</label>
                        <Input
                          value={candidateMoves}
                          onChange={(e) => setCandidateMoves(e.target.value)}
                          placeholder="Enter your calculated line..."
                          className="mt-1 bg-[#0d1117] border-[#30363d] text-[#f5f0e8]"
                        />
                      </div>
                      
                      {!showCalculation ? (
                        <Button
                          onClick={submitCalculation}
                          disabled={!candidateMoves.trim()}
                          className="bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                        >
                          Submit Calculation
                        </Button>
                      ) : (
                        <div>
                          <div className="p-3 bg-[#0d1117] rounded mb-4">
                            <p className="text-[#8b949e] text-sm">Your line:</p>
                            <p className="text-[#f5f0e8]">{candidateMoves}</p>
                          </div>
                          <Button
                            onClick={() => {
                              setShowCalculation(false)
                              setCandidateMoves('')
                              nextPosition()
                            }}
                            className="bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836]"
                          >
                            Next Position
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calculator className="w-12 h-12 mx-auto mb-4 text-[#30363d]" />
                    <p className="text-[#8b949e]">Select a theme to practice calculation</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Progress Chart */}
          {selectedTheme && themeProgress[selectedTheme]?.attempts?.length > 2 && (
            <Card className="bg-[#161b22] border-[#30363d] mt-6">
              <CardHeader>
                <CardTitle className="text-[#f5f0e8] text-base">Accuracy Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={getAccuracyTrend(selectedTheme)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
                    <XAxis dataKey="attempt" stroke="#8b949e" />
                    <YAxis domain={[0, 100]} stroke="#8b949e" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#161b22', border: '1px solid #30363d' }}
                      labelStyle={{ color: '#f5f0e8' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="accuracy"
                      stroke="#f0c040"
                      strokeWidth={2}
                      dot={{ fill: '#f0c040', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
