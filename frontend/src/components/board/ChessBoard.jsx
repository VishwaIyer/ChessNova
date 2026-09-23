import { useMemo, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'

const LIGHT = '#f0e6d2'
const DARK = '#b58863'
const PROMOTIONS = [
  { piece: 'q', label: '♛', name: 'Queen' },
  { piece: 'r', label: '♜', name: 'Rook' },
  { piece: 'b', label: '♝', name: 'Bishop' },
  { piece: 'n', label: '♞', name: 'Knight' },
]

/**
 * The one chessboard used by every screen. It is "controlled": the parent owns the position (FEN) and
 * decides whether a move is accepted. The board only offers legal moves (drag or click-click), shows
 * legal targets, the last move and check, and asks which piece to promote to.
 *
 * @param fen         position to show
 * @param orientation 'white' | 'black' (which side is at the bottom)
 * @param movable     'white' | 'black' | 'both' | null - who may move (and only on their turn)
 * @param onMove      ({ from, to, promotion }) => boolean | void; return false to reject
 * @param lastMove    [from, to] to highlight
 * @param arrows      [{ from, to, color }]
 * @param highlights  { square: cssStyle } extra square styles
 */
export default function ChessBoard({
  fen,
  orientation = 'white',
  movable = null,
  onMove,
  lastMove = null,
  arrows = [],
  highlights = {},
  id = 'board',
}) {
  // Selection and pending promotion are tied to the position they were made in, so they reset
  // automatically whenever the position changes.
  const [selection, setSelection] = useState({ fen: null, square: null })
  const [pending, setPending] = useState({ fen: null, move: null })
  const selected = selection.fen === fen ? selection.square : null
  const promotion = pending.fen === fen ? pending.move : null

  const chess = useMemo(() => {
    try {
      return new Chess(fen)
    } catch {
      return null
    }
  }, [fen])
  const turn = chess ? (chess.turn() === 'w' ? 'white' : 'black') : null
  const canMove = Boolean(chess && onMove && (movable === 'both' || movable === turn) && !chess.isGameOver())

  const targets = useMemo(
    () => (selected && chess ? chess.moves({ square: selected, verbose: true }).map((m) => m.to) : []),
    [selected, chess]
  )

  function tryMove(from, to) {
    if (!canMove) return false
    const candidates = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to)
    if (candidates.length === 0) return false
    setSelection({ fen, square: null })
    if (candidates.some((m) => m.promotion)) {
      setPending({ fen, move: { from, to } })
      return false // the piece snaps back until a promotion piece is chosen
    }
    return onMove({ from, to }) !== false
  }

  function choosePromotion(piece) {
    const move = promotion
    setPending({ fen: null, move: null })
    if (move) onMove({ ...move, promotion: piece })
  }

  function ownPiece(pieceType) {
    return pieceType && pieceType[0] === (turn === 'white' ? 'w' : 'b')
  }

  const squareStyles = useMemo(() => {
    const styles = {}
    if (lastMove) {
      for (const sq of lastMove) styles[sq] = { background: 'rgba(205, 210, 106, 0.55)' }
    }
    if (chess?.inCheck()) {
      const kingSquare = findKing(chess, chess.turn())
      if (kingSquare) {
        styles[kingSquare] = {
          background: 'radial-gradient(circle, rgba(255,0,0,0.85) 0%, rgba(231,0,0,0.5) 40%, transparent 75%)',
        }
      }
    }
    if (selected) styles[selected] = { ...(styles[selected] || {}), background: 'rgba(20, 85, 30, 0.5)' }
    for (const sq of targets) {
      const occupied = chess.get(sq)
      styles[sq] = {
        ...(styles[sq] || {}),
        background: occupied
          ? 'radial-gradient(transparent 0%, transparent 78%, rgba(20,85,0,0.35) 80%)'
          : 'radial-gradient(rgba(20,85,30,0.45) 22%, transparent 24%)',
      }
    }
    return { ...styles, ...highlights }
  }, [lastMove, chess, selected, targets, highlights])

  const options = {
    id,
    position: fen,
    boardOrientation: orientation,
    allowDragging: canMove,
    allowDrawingArrows: true,
    arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: a.color || 'rgba(0,160,70,0.8)' })),
    squareStyles,
    lightSquareStyle: { backgroundColor: LIGHT },
    darkSquareStyle: { backgroundColor: DARK },
    animationDurationInMs: 180,
    canDragPiece: ({ piece }) => canMove && ownPiece(piece?.pieceType),
    onPieceDrop: ({ sourceSquare, targetSquare }) => (targetSquare ? tryMove(sourceSquare, targetSquare) : false),
    onSquareClick: ({ square, piece }) => {
      if (selected && targets.includes(square)) {
        tryMove(selected, square)
      } else if (canMove && piece && ownPiece(piece.pieceType)) {
        setSelection({ fen, square: square === selected ? null : square })
      } else {
        setSelection({ fen, square: null })
      }
    },
  }

  return (
    <div className="relative w-full select-none" data-testid="chess-board">
      <div className="chess-board">
        <Chessboard options={options} />
      </div>
      {promotion && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 rounded">
          <div className="bg-card border border-border rounded-lg p-3 shadow-xl">
            <p className="text-sm text-muted-foreground mb-2 text-center">Promote to</p>
            <div className="flex gap-2">
              {PROMOTIONS.map((p) => (
                <button
                  key={p.piece}
                  type="button"
                  title={p.name}
                  aria-label={`Promote to ${p.name}`}
                  onClick={() => choosePromotion(p.piece)}
                  className="w-12 h-12 text-3xl rounded bg-secondary hover:bg-primary hover:text-primary-foreground"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-2 w-full text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setPending({ fen: null, move: null })}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function findKing(chess, color) {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) return cell.square
    }
  }
  return null
}
