'use client'

import { useEffect, useRef } from 'react'
import { Chessground } from 'chessground'

export default function ChessBoard({ fen = 'start', config = {} }) {
  const boardRef = useRef(null)
  const groundRef = useRef(null)

  useEffect(() => {
    if (boardRef.current && !groundRef.current) {
      groundRef.current = Chessground(boardRef.current, {
        fen: fen === 'start' ? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' : fen,
        animation: { enabled: true, duration: 200 },
        movable: {
          free: false,
          color: 'white',
          showDests: true
        },
        draggable: {
          enabled: true,
          showGhost: true
        },
        highlight: {
          lastMove: true,
          check: true
        },
        premovable: {
          enabled: true
        },
        ...config
      })
    }

    return () => {
      if (groundRef.current) {
        groundRef.current.destroy()
        groundRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (groundRef.current && fen) {
      groundRef.current.set({
        fen: fen === 'start' ? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' : fen
      })
    }
  }, [fen])

  return (
    <div 
      ref={boardRef} 
      className="chess-board"
      style={{ width: '400px', height: '400px' }}
    />
  )
}
