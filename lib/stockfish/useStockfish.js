'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

export function useStockfish() {
  const workerRef = useRef(null)
  const [isReady, setIsReady] = useState(false)
  const [evaluation, setEvaluation] = useState(null)
  const [bestMove, setBestMove] = useState(null)
  const callbackRef = useRef(null)

  useEffect(() => {
    // Create worker
    workerRef.current = new Worker('/stockfish.js')
    
    workerRef.current.onmessage = (e) => {
      const { type, ...data } = e.data
      
      switch (type) {
        case 'ready':
          setIsReady(true)
          break
        case 'bestmove':
          setBestMove(data.move)
          if (callbackRef.current) {
            callbackRef.current({ type: 'bestmove', move: data.move })
          }
          break
        case 'info':
          setEvaluation({
            score: data.scoreType === 'mate' ? `M${data.score}` : data.score / 100,
            depth: data.depth,
            pv: data.pv
          })
          break
        case 'error':
          console.error('Stockfish error:', data.error)
          break
      }
    }
    
    // Initialize Stockfish
    workerRef.current.postMessage({ type: 'init' })
    
    return () => {
      if (workerRef.current) {
        workerRef.current.postMessage({ type: 'quit' })
        workerRef.current.terminate()
      }
    }
  }, [])

  const evaluate = useCallback((fen, depth = 20) => {
    return new Promise((resolve) => {
      if (!workerRef.current || !isReady) {
        resolve(null)
        return
      }
      
      callbackRef.current = resolve
      workerRef.current.postMessage({ type: 'eval', fen, depth })
      
      // Timeout after 10 seconds
      setTimeout(() => {
        if (callbackRef.current === resolve) {
          callbackRef.current = null
          resolve(null)
        }
      }, 10000)
    })
  }, [isReady])

  const stop = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'stop' })
    }
  }, [])

  const setPosition = useCallback((fen, moves = []) => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'position', fen, moves })
    }
  }, [])

  const go = useCallback((depth = 20) => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'go', depth })
    }
  }, [])

  return {
    isReady,
    evaluation,
    bestMove,
    evaluate,
    stop,
    setPosition,
    go
  }
}
