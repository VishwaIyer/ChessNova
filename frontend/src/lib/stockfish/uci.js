// Parsing of Stockfish's text output (the UCI protocol). Kept free of React so it can be unit-tested.

/**
 * Parses an "info ..." line. Returns null for lines without a score.
 * Scores are from the point of view of the side to move, as Stockfish reports them.
 */
export function parseInfo(line) {
  if (!line.startsWith('info ') || !line.includes(' score ')) return null
  const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0)
  const multipv = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1)
  const score = / score (cp|mate) (-?\d+)/.exec(line)
  const pv = / pv (.+)$/.exec(line)?.[1]?.trim().split(/\s+/) ?? []
  if (!score) return null
  return {
    depth,
    multipv,
    cp: score[1] === 'cp' ? Number(score[2]) : null,
    mate: score[1] === 'mate' ? Number(score[2]) : null,
    pv,
  }
}

/** "bestmove e2e4 ponder e7e5" -> "e2e4"; "(none)" when there is no legal move. */
export function parseBestMove(line) {
  if (!line.startsWith('bestmove')) return undefined
  const move = line.split(/\s+/)[1]
  return move && move !== '(none)' ? move : null
}

/** Converts a side-to-move score into White's point of view. */
export function toWhitePerspective(info, sideToMove) {
  if (!info || sideToMove === 'w') return info
  return { ...info, cp: info.cp == null ? null : -info.cp, mate: info.mate == null ? null : -info.mate }
}

/** A single number for comparisons and eval bars: mates count as +/- 10000 (closer mates are bigger). */
export function scoreValue(info) {
  if (!info) return 0
  if (info.mate != null) return info.mate > 0 ? 10000 - info.mate : -10000 - info.mate
  return info.cp ?? 0
}

export function formatScore(info) {
  if (!info) return '0.00'
  if (info.mate != null) return `${info.mate > 0 ? '' : '-'}M${Math.abs(info.mate)}`
  const pawns = (info.cp ?? 0) / 100
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`
}

/** 0..100 for an evaluation bar (50 = equal), White's point of view. */
export function evalBarPercent(info) {
  if (!info) return 50
  if (info.mate != null) return info.mate > 0 ? 100 : 0
  const capped = Math.max(-800, Math.min(800, info.cp ?? 0))
  // Logistic curve so small advantages are visible and big ones flatten out.
  return Math.round(100 / (1 + Math.exp(-capped / 250)))
}
