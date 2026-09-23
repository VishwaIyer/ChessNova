/**
 * Live-game clocks. The server sends each side's time left *at the moment the current turn started*
 * (turnStartedAt) plus its own time (serverTime). The side to move has been thinking since turnStartedAt,
 * so we subtract the time already passed on the server when the message was sent, plus the time passed
 * on this device since it arrived. Using the arrival time avoids depending on the device's clock being right.
 */
export function remainingTimes(state, receivedAt, now = Date.now()) {
  const white = state.whiteTimeMs
  const black = state.blackTimeMs
  if (state.status !== 'ACTIVE' || !state.turnStartedAt) return { white, black }
  const elapsedOnServer = Math.max(0, Date.parse(state.serverTime) - Date.parse(state.turnStartedAt))
  const elapsedHere = Math.max(0, now - receivedAt)
  const running = elapsedOnServer + elapsedHere
  return state.turn === 'WHITE'
    ? { white: Math.max(0, white - running), black }
    : { white, black: Math.max(0, black - running) }
}

export function formatClock(ms) {
  const totalTenths = Math.max(0, Math.floor(ms / 100))
  const minutes = Math.floor(totalTenths / 600)
  const seconds = Math.floor((totalTenths % 600) / 10)
  if (ms < 10_000) return `${seconds}.${totalTenths % 10}`
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export const TERMINATION_TEXT = {
  CHECKMATE: 'by checkmate',
  RESIGNATION: 'by resignation',
  TIMEOUT: 'on time',
  TIMEOUT_VS_INSUFFICIENT_MATERIAL: 'time ran out, but the opponent could not checkmate',
  NO_SHOW: 'a player did not make a move in time',
  STALEMATE: 'by stalemate',
  THREEFOLD_REPETITION: 'by threefold repetition',
  FIFTY_MOVE_RULE: 'by the 50-move rule',
  INSUFFICIENT_MATERIAL: 'insufficient material',
  AGREEMENT: 'by agreement',
  ADMIN_DECISION: 'decided by the arbiter',
}
