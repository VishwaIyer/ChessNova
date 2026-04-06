import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const initialState = {
  // User & Profile
  currentUser: null,
  studentProfile: null,
  
  // Active Game State
  activeGame: {
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    pgn: ''
  },
  
  // Puzzle Session
  puzzleSession: {
    puzzle: null,
    attempts: 0,
    streak: 0
  },
  
  // Trainer Session
  trainerSession: {
    type: null,
    position: null,
    fen: null
  },
  
  // Tournament State
  tournamentState: {
    activeTournament: null,
    registrations: [],
    standings: []
  }
}

export const useChessStore = create(
  devtools(
    (set, get) => ({
      ...initialState,

      // User Actions
      setCurrentUser: (user) => set({ currentUser: user }, false, 'setCurrentUser'),
      setStudentProfile: (profile) => set({ studentProfile: profile }, false, 'setStudentProfile'),
      clearUser: () => set({ currentUser: null, studentProfile: null }, false, 'clearUser'),

      // Active Game Actions
      setActiveGame: (gameData) => set((state) => ({
        activeGame: { ...state.activeGame, ...gameData }
      }), false, 'setActiveGame'),
      resetActiveGame: () => set({
        activeGame: initialState.activeGame
      }, false, 'resetActiveGame'),

      // Puzzle Session Actions
      setPuzzleSession: (puzzleData) => set((state) => ({
        puzzleSession: { ...state.puzzleSession, ...puzzleData }
      }), false, 'setPuzzleSession'),
      incrementAttempts: () => set((state) => ({
        puzzleSession: { ...state.puzzleSession, attempts: state.puzzleSession.attempts + 1 }
      }), false, 'incrementAttempts'),
      incrementStreak: () => set((state) => ({
        puzzleSession: { ...state.puzzleSession, streak: state.puzzleSession.streak + 1 }
      }), false, 'incrementStreak'),
      resetStreak: () => set((state) => ({
        puzzleSession: { ...state.puzzleSession, streak: 0 }
      }), false, 'resetStreak'),
      resetPuzzleSession: () => set({
        puzzleSession: initialState.puzzleSession
      }, false, 'resetPuzzleSession'),

      // Trainer Session Actions
      setTrainerSession: (trainerData) => set((state) => ({
        trainerSession: { ...state.trainerSession, ...trainerData }
      }), false, 'setTrainerSession'),
      resetTrainerSession: () => set({
        trainerSession: initialState.trainerSession
      }, false, 'resetTrainerSession'),

      // Tournament Actions
      setTournamentState: (tournamentData) => set((state) => ({
        tournamentState: { ...state.tournamentState, ...tournamentData }
      }), false, 'setTournamentState'),
      resetTournamentState: () => set({
        tournamentState: initialState.tournamentState
      }, false, 'resetTournamentState'),

      // Reset All
      resetStore: () => set(initialState, false, 'resetStore')
    }),
    { name: 'ChessAcademyStore' }
  )
)
