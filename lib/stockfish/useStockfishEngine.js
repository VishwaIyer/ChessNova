'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

// ELO to skill level mapping
const ELO_SETTINGS = {
  1000: { skill: 1, depth: 5 },
  1300: { skill: 5, depth: 8 },
  1600: { skill: 10, depth: 12 },
  1900: { skill: 15, depth: 15 },
  2200: { skill: 20, depth: 20 }
}

export function useStockfishEngine() {
  const workerRef = useRef(null)
  const [isReady, setIsReady] = useState(false)
  const [currentElo, setCurrentElo] = useState(1600)
  const [thinking, setThinking] = useState(false)
  const [bestMove, setBestMove] = useState(null)
  const [evaluation, setEvaluation] = useState(null)
  const resolveRef = useRef(null)

  useEffect(() => {
    workerRef.current = new Worker('/stockfish.js')
    
    workerRef.current.onmessage = (e) => {
      const { type, ...data } = e.data
      
      switch (type) {
        case 'ready':
          setIsReady(true)
          // Set initial skill level
          setEngineStrength(currentElo)
          break
        case 'bestmove':
          setThinking(false)
          setBestMove(data.move)
          if (resolveRef.current) {
            resolveRef.current(data.move)
            resolveRef.current = null
          }
          break
        case 'info':
          setEvaluation({
            score: data.scoreType === 'mate' 
              ? (data.score > 0 ? 10000 : -10000) 
              : data.score,
            depth: data.depth,
            pv: data.pv
          })
          break
        case 'error':
          console.error('Stockfish error:', data.error)
          setThinking(false)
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

  const setEngineStrength = useCallback((elo) => {
    if (!workerRef.current) return
    
    setCurrentElo(elo)
    const settings = ELO_SETTINGS[elo] || ELO_SETTINGS[1600]
    
    // UCI_LimitStrength limits the engine to play at specified ELO
    workerRef.current.postMessage({ 
      type: 'command', 
      command: 'setoption name UCI_LimitStrength value true' 
    })
    workerRef.current.postMessage({ 
      type: 'command', 
      command: `setoption name UCI_Elo value ${elo}` 
    })
    workerRef.current.postMessage({ 
      type: 'command', 
      command: `setoption name Skill Level value ${settings.skill}` 
    })
  }, [])

  const getMove = useCallback((fen, timeMs = 2000) => {
    return new Promise((resolve) => {
      if (!workerRef.current || !isReady) {
        resolve(null)
        return
      }
      
      setThinking(true)
      resolveRef.current = resolve
      
      const settings = ELO_SETTINGS[currentElo] || ELO_SETTINGS[1600]
      
      workerRef.current.postMessage({ type: 'position', fen })
      workerRef.current.postMessage({ 
        type: 'command', 
        command: `go movetime ${timeMs} depth ${settings.depth}` 
      })
      
      // Timeout safety
      setTimeout(() => {
        if (resolveRef.current === resolve) {
          workerRef.current.postMessage({ type: 'stop' })
        }
      }, timeMs + 2000)
    })
  }, [isReady, currentElo])

  const stop = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'stop' })
      setThinking(false)
    }
  }, [])

  const newGame = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'command', command: 'ucinewgame' })
    }
    setBestMove(null)
    setEvaluation(null)
  }, [])

  return {
    isReady,
    thinking,
    bestMove,
    evaluation,
    currentElo,
    setEngineStrength,
    getMove,
    stop,
    newGame
  }
}
