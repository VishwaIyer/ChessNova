import { useCallback, useRef, useState } from 'react'
import { useStockfish } from './useStockfish'
import { parseBestMove, parseInfo, toWhitePerspective } from './uci'

/**
 * Stockfish as an analyst: evaluates a position and returns its top lines, with scores converted to
 * White's point of view. One analysis runs at a time; starting a new one cancels the previous.
 */
export function useStockfishAnalysis() {
  const { ready, error, send, listen } = useStockfish()
  const [analyzing, setAnalyzing] = useState(false)
  const cancelRef = useRef(null)

  /** Resolves with { bestMove, lines: [{ rank, cp, mate, pv, depth }] } or null if cancelled. */
  const analyze = useCallback(
    (fen, { depth = 14, lines = 3 } = {}) =>
      new Promise((resolve) => {
        cancelRef.current?.()
        const sideToMove = fen.split(' ')[1]
        const byRank = new Map()
        const stopListening = listen((line) => {
          const info = parseInfo(line)
          if (info) {
            byRank.set(info.multipv, { rank: info.multipv, ...toWhitePerspective(info, sideToMove) })
            return
          }
          const best = parseBestMove(line)
          if (best === undefined) return
          finish({ bestMove: best, lines: [...byRank.values()].sort((a, b) => a.rank - b.rank) })
        })
        function finish(result) {
          stopListening()
          cancelRef.current = null
          setAnalyzing(false)
          resolve(result)
        }
        cancelRef.current = () => {
          send('stop')
          finish(null)
        }
        setAnalyzing(true)
        send(`setoption name MultiPV value ${lines}`)
        send(`position fen ${fen}`)
        send(`go depth ${depth}`)
      }),
    [send, listen]
  )

  const stop = useCallback(() => cancelRef.current?.(), [])

  return { ready, error, analyzing, analyze, stop }
}
