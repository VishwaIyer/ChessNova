import { describe, expect, it } from 'vitest'
import { formatClock, remainingTimes } from './clock'
import { classifyLoss, movePgn } from './review'
import { parsePGNToLines } from './openingRepertoire'
import { calculateSM2, calculateMemoryScore } from './sm2'
import { parseUci, toUci } from './moves'

describe('live clock', () => {
  const state = {
    status: 'ACTIVE',
    turn: 'WHITE',
    whiteTimeMs: 60_000,
    blackTimeMs: 45_000,
    turnStartedAt: '2026-10-01T10:00:00.000Z',
    serverTime: '2026-10-01T10:00:05.000Z',
  }

  it('runs only the clock of the side to move', () => {
    // 5 s had passed on the server when the message was sent, plus 2 s since it arrived here.
    expect(remainingTimes(state, 1000, 3000)).toEqual({ white: 53_000, black: 45_000 })
  })

  it('never goes below zero and stops when the game is over', () => {
    expect(remainingTimes(state, 0, 10_000_000).white).toBe(0)
    expect(remainingTimes({ ...state, status: 'FINISHED' }, 0, 10_000_000)).toEqual({ white: 60_000, black: 45_000 })
  })

  it('formats minutes, and tenths in the last ten seconds', () => {
    expect(formatClock(185_000)).toBe('3:05')
    expect(formatClock(9_450)).toBe('9.4')
    expect(formatClock(-5)).toBe('0.0')
  })
})

describe('move review', () => {
  it('grades moves by the centipawns they lose', () => {
    expect(classifyLoss(0).label).toBe('Best')
    expect(classifyLoss(80).label).toBe('Inaccuracy')
    expect(classifyLoss(250).label).toBe('Mistake')
    expect(classifyLoss(900).label).toBe('Blunder')
  })

  it('writes engine lines in readable notation', () => {
    expect(movePgn('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e4', 'e7e5', 'g1f3'])).toBe('1. e4 e5 2. Nf3')
    expect(movePgn('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', ['c7c5'])).toBe('1… c5')
  })

  it('converts between move objects and UCI', () => {
    expect(parseUci('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
    expect(toUci({ from: 'g1', to: 'f3' })).toBe('g1f3')
  })
})

describe('PGN import', () => {
  it('turns games into lines in the repertoire move format, including castling', () => {
    const { lines, errors } = parsePGNToLines('[Event "Italian"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 *', 'white')
    expect(errors).toEqual([])
    expect(lines).toHaveLength(1)
    expect(lines[0].name).toBe('Italian')
    expect(lines[0].color).toBe('white')
    expect(lines[0].moves).toEqual(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1', 'g8f6'])
  })

  it('ignores comments and side variations, and reports bad games', () => {
    const { lines } = parsePGNToLines('1. d4 {main} d5 (1... Nf6 2. c4) 2. c4 *')
    expect(lines[0].moves).toEqual(['d2d4', 'd7d5', 'c2c4'])
    expect(parsePGNToLines('1. e4 e4 *').errors).toHaveLength(1)
  })
})

describe('spaced repetition (SM-2)', () => {
  it('lengthens the interval after good recalls and resets after a failure', () => {
    const first = calculateSM2(null, 5)
    const second = calculateSM2(first, 5)
    const third = calculateSM2(second, 5)
    expect([first.interval, second.interval]).toEqual([1, 6])
    expect(third.interval).toBeGreaterThan(6)
    expect(calculateSM2(third, 1).interval).toBe(1)
  })

  it('scores memory from the last attempts', () => {
    expect(calculateMemoryScore([{ correct: true }, { correct: false }, { correct: true }, { correct: true }])).toBe(75)
  })
})
