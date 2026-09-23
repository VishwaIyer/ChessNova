import { Chess } from 'chess.js'

/**
 * How bad a move was, from the centipawns (hundredths of a pawn) it lost compared with the engine's best.
 * Thresholds follow common practice (Lichess uses similar bands).
 */
export function classifyLoss(loss) {
  if (loss <= 20) return { label: 'Best', symbol: '', color: 'text-green-400' }
  if (loss <= 50) return { label: 'Good', symbol: '', color: 'text-green-300' }
  if (loss <= 100) return { label: 'Inaccuracy', symbol: '?!', color: 'text-yellow-400' }
  if (loss <= 300) return { label: 'Mistake', symbol: '?', color: 'text-orange-400' }
  return { label: 'Blunder', symbol: '??', color: 'text-red-400' }
}

/** Turns engine moves ("e2e4 e7e5") into readable notation ("1. e4 e5") from a position. */
export function movePgn(fen, uciMoves) {
  const chess = new Chess(fen)
  let moveNumber = Number(fen.split(' ')[5] || 1)
  let whiteToMove = fen.split(' ')[1] === 'w'
  const parts = []
  for (const uci of uciMoves) {
    let move
    try {
      move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    } catch {
      break
    }
    if (whiteToMove) parts.push(`${moveNumber}.`)
    else if (parts.length === 0) parts.push(`${moveNumber}…`)
    parts.push(move.san)
    if (!whiteToMove) moveNumber++
    whiteToMove = !whiteToMove
  }
  return parts.join(' ')
}
