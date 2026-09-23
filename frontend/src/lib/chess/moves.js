/** "e2e4" / "e7e8q" -> { from, to, promotion } */
export function parseUci(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined }
}

export function toUci({ from, to, promotion }) {
  return from + to + (promotion || '')
}
