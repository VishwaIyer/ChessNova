import { useCallback, useRef, useState } from 'react'
import { useStockfish } from './useStockfish'
import { parseBestMove } from './uci'

/**
 * Stockfish as a sparring partner. Stockfish can only weaken itself to about 1320 Elo with its own
 * "UCI_Elo" setting, so the two lowest levels use its "Skill Level" setting with short thinking time.
 */
export const LEVELS = [
  { value: 1000, label: 'Beginner (~1000)', skill: 0, movetime: 150 },
  { value: 1300, label: 'Casual (~1300)', skill: 3, movetime: 300 },
  { value: 1600, label: 'Club (1600)', elo: 1600, movetime: 800 },
  { value: 1900, label: 'Advanced (1900)', elo: 1900, movetime: 1000 },
  { value: 2200, label: 'Expert (2200)', elo: 2200, movetime: 1200 },
]

export function useStockfishEngine() {
  const { ready, error, send, listen } = useStockfish()
  const [thinking, setThinking] = useState(false)
  const levelRef = useRef(LEVELS[2])
  const pendingRef = useRef(null)

  const setLevel = useCallback(
    (value) => {
      const level = LEVELS.find((l) => l.value === Number(value)) ?? LEVELS[2]
      levelRef.current = level
      if (level.elo) {
        send('setoption name UCI_LimitStrength value true')
        send(`setoption name UCI_Elo value ${level.elo}`)
      } else {
        send('setoption name UCI_LimitStrength value false')
        send(`setoption name Skill Level value ${level.skill}`)
      }
    },
    [send]
  )

  const newGame = useCallback(() => {
    send('ucinewgame')
    send('isready')
  }, [send])

  /** Resolves with the engine's move in UCI ("e7e5"), or null if there is none or it was cancelled. */
  const getMove = useCallback(
    (fen) =>
      new Promise((resolve) => {
        if (pendingRef.current) {
          send('stop')
          pendingRef.current(null)
        }
        const stopListening = listen((line) => {
          const best = parseBestMove(line)
          if (best === undefined) return
          stopListening()
          pendingRef.current = null
          setThinking(false)
          resolve(best)
        })
        pendingRef.current = (value) => {
          stopListening()
          pendingRef.current = null
          setThinking(false)
          resolve(value)
        }
        setThinking(true)
        send(`position fen ${fen}`)
        send(`go movetime ${levelRef.current.movetime}`)
      }),
    [send, listen]
  )

  const stop = useCallback(() => {
    if (pendingRef.current) {
      send('stop')
      pendingRef.current(null)
    }
  }, [send])

  return { ready, error, thinking, setLevel, newGame, getMove, stop }
}
