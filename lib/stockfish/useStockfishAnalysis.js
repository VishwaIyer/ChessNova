'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

export function useStockfishAnalysis() {
  const workerRef = useRef(null)
  const [isReady, setIsReady] = useState(false)
  const [currentEval, setCurrentEval] = useState(null)
  const [topMoves, setTopMoves] = useState([])
  const [analyzing, setAnalyzing] = useState(false)
  const resolveRef = useRef(null)
  const pvLinesRef = useRef([])

  useEffect(() => {
    workerRef.current = new Worker('/stockfish.js')
    
    workerRef.current.onmessage = (e) => {
      const { type, ...data } = e.data
      
      switch (type) {
        case 'ready':
          setIsReady(true)
          break
        case 'message':
          // Parse multipv info lines
          if (data.data && data.data.includes('info') && data.data.includes('multipv')) {
            parseMultiPvLine(data.data)
          }
          break
        case 'info':
          setCurrentEval({
            score: data.scoreType === 'mate' ? (data.score > 0 ? 10000 : -10000) : data.score,
            scoreDisplay: data.scoreType === 'mate' ? `M${Math.abs(data.score)}` : (data.score / 100).toFixed(2),
            depth: data.depth,
            pv: data.pv,
            isMate: data.scoreType === 'mate'
          })
          break
        case 'bestmove':
          setAnalyzing(false)
          setTopMoves([...pvLinesRef.current])
          if (resolveRef.current) {
            resolveRef.current({
              eval: currentEval,
              topMoves: pvLinesRef.current
            })
            resolveRef.current = null
          }
          break
        case 'error':
          console.error('Stockfish error:', data.error)
          setAnalyzing(false)
          break
      }
    }
    
    workerRef.current.postMessage({ type: 'init' })
    
    return () => {
      if (workerRef.current) {
        workerRef.current.postMessage({ type: 'quit' })
        workerRef.current.terminate()
      }
    }
  }, [])

  const parseMultiPvLine = (line) => {
    const multipvMatch = line.match(/multipv (\d+)/)
    const scoreMatch = line.match(/score (cp|mate) (-?\d+)/)
    const depthMatch = line.match(/depth (\d+)/)
    const pvMatch = line.match(/pv (.+)/)
    
    if (multipvMatch && scoreMatch && pvMatch) {
      const pvIndex = parseInt(multipvMatch[1]) - 1
      const score = scoreMatch[1] === 'mate' 
        ? (parseInt(scoreMatch[2]) > 0 ? 10000 : -10000)
        : parseInt(scoreMatch[2])
      const scoreDisplay = scoreMatch[1] === 'mate'
        ? `M${Math.abs(parseInt(scoreMatch[2]))}`
        : (parseInt(scoreMatch[2]) / 100).toFixed(2)
      const depth = depthMatch ? parseInt(depthMatch[1]) : 0
      const moves = pvMatch[1].split(' ')
      
      pvLinesRef.current[pvIndex] = {
        rank: pvIndex + 1,
        score,
        scoreDisplay,
        depth,
        moves,
        bestMove: moves[0],
        isMate: scoreMatch[1] === 'mate'
      }
    }
  }

  const analyzePosition = useCallback((fen, depth = 18) => {
    return new Promise((resolve) => {
      if (!workerRef.current || !isReady) {
        resolve(null)
        return
      }
      
      setAnalyzing(true)
      pvLinesRef.current = []
      resolveRef.current = resolve
      
      // Set multipv to 3 for top 3 moves
      workerRef.current.postMessage({ type: 'command', command: 'setoption name MultiPV value 3' })
      workerRef.current.postMessage({ type: 'position', fen })
      workerRef.current.postMessage({ type: 'go', depth })
      
      // Timeout after 15 seconds
      setTimeout(() => {
        if (resolveRef.current === resolve) {
          workerRef.current.postMessage({ type: 'stop' })
        }
      }, 15000)
    })
  }, [isReady])

  const stop = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'stop' })
      setAnalyzing(false)
    }
  }, [])

  return {
    isReady,
    currentEval,
    topMoves,
    analyzing,
    analyzePosition,
    stop
  }
}
