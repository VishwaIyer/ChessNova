import { create } from 'zustand'

/**
 * App-wide state that is not tied to one screen:
 *  - activeGame: the live tournament game the student is playing right now (or null). While it is set,
 *    the engine-based tools are locked so nobody can get computer help during a game.
 *  - reviewPgn: a game handed from "Play vs Computer" to "Game Review".
 */
export const useChessStore = create((set) => ({
  activeGame: null,
  setActiveGame: (activeGame) => set({ activeGame }),

  reviewPgn: null,
  setReviewPgn: (reviewPgn) => set({ reviewPgn }),
}))
