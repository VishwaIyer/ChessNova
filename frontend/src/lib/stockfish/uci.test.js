import { describe, expect, it } from 'vitest'
import { evalBarPercent, formatScore, parseBestMove, parseInfo, scoreValue, toWhitePerspective } from './uci'

describe('parseInfo', () => {
  it('reads depth, line number, score and main line', () => {
    const info = parseInfo('info depth 18 seldepth 24 multipv 2 score cp -35 nodes 1 nps 2 pv e7e5 g1f3 b8c6')
    expect(info).toEqual({ depth: 18, multipv: 2, cp: -35, mate: null, pv: ['e7e5', 'g1f3', 'b8c6'] })
  })

  it('reads mate scores', () => {
    expect(parseInfo('info depth 5 score mate -3 pv h7h6').mate).toBe(-3)
  })

  it('ignores lines without a score', () => {
    expect(parseInfo('info string NNUE evaluation using nn.bin')).toBeNull()
    expect(parseInfo('uciok')).toBeNull()
  })
})

describe('parseBestMove', () => {
  it('returns the move, null for no move, undefined for other lines', () => {
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toBe('e2e4')
    expect(parseBestMove('bestmove (none)')).toBeNull()
    expect(parseBestMove('readyok')).toBeUndefined()
  })
})

describe('scores', () => {
  it('flips scores to white when black is to move', () => {
    expect(toWhitePerspective({ cp: 50, mate: null }, 'b').cp).toBe(-50)
    expect(toWhitePerspective({ cp: 50, mate: null }, 'w').cp).toBe(50)
  })

  it('orders mates above any centipawn score, faster mates higher', () => {
    expect(scoreValue({ mate: 1 })).toBeGreaterThan(scoreValue({ mate: 3 }))
    expect(scoreValue({ mate: 3 })).toBeGreaterThan(scoreValue({ cp: 2000 }))
    expect(scoreValue({ mate: -2 })).toBeLessThan(scoreValue({ cp: -2000 }))
  })

  it('formats and scales for the evaluation bar', () => {
    expect(formatScore({ cp: 123 })).toBe('+1.23')
    expect(formatScore({ mate: -4 })).toBe('-M4')
    expect(evalBarPercent(null)).toBe(50)
    expect(evalBarPercent({ cp: 0 })).toBe(50)
    expect(evalBarPercent({ cp: 300 })).toBeGreaterThan(70)
    expect(evalBarPercent({ mate: -1 })).toBe(0)
  })
})
