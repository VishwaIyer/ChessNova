import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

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
    currentFen: null,
    solutionMoves: [],
    currentMoveIndex: 0,
    playerColor: 'white',
    attempts: 0,
    streak: 0,
    hintsUsed: 0,
    startTime: null,
    elapsedTime: 0,
    status: 'idle', // idle, playing, success, failed
    showingSolution: false,
    rating: 1200,
    dailyStreak: [],
    todayPuzzlesSolved: 0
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
    persist(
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
        
        startPuzzle: (puzzle, fen, solutionMoves, playerColor) => set((state) => ({
          puzzleSession: {
            ...state.puzzleSession,
            puzzle,
            currentFen: fen,
            solutionMoves,
            currentMoveIndex: 0,
            playerColor,
            startTime: Date.now(),
            elapsedTime: 0,
            status: 'playing',
            showingSolution: false,
            hintsUsed: 0
          }
        }), false, 'startPuzzle'),
        
        updateCurrentFen: (fen) => set((state) => ({
          puzzleSession: { ...state.puzzleSession, currentFen: fen }
        }), false, 'updateCurrentFen'),
        
        advanceMoveIndex: () => set((state) => ({
          puzzleSession: { 
            ...state.puzzleSession, 
            currentMoveIndex: state.puzzleSession.currentMoveIndex + 1 
          }
        }), false, 'advanceMoveIndex'),
        
        puzzleSuccess: () => set((state) => {
          const today = new Date().toISOString().split('T')[0]
          const existingStreak = state.puzzleSession.dailyStreak.find(d => d.date === today)
          let newDailyStreak = [...state.puzzleSession.dailyStreak]
          
          if (existingStreak) {
            newDailyStreak = newDailyStreak.map(d => 
              d.date === today ? { ...d, count: d.count + 1 } : d
            )
          } else {
            newDailyStreak.push({ date: today, count: 1 })
          }
          
          // Keep only last 365 days
          newDailyStreak = newDailyStreak.slice(-365)
          
          return {
            puzzleSession: {
              ...state.puzzleSession,
              status: 'success',
              streak: state.puzzleSession.streak + 1,
              rating: state.puzzleSession.rating + 15,
              dailyStreak: newDailyStreak,
              todayPuzzlesSolved: state.puzzleSession.todayPuzzlesSolved + 1,
              elapsedTime: Date.now() - state.puzzleSession.startTime
            }
          }
        }, false, 'puzzleSuccess'),
        
        puzzleFailed: () => set((state) => ({
          puzzleSession: {
            ...state.puzzleSession,
            status: 'failed',
            streak: 0,
            rating: Math.max(100, state.puzzleSession.rating - 10),
            attempts: state.puzzleSession.attempts + 1,
            elapsedTime: Date.now() - state.puzzleSession.startTime
          }
        }), false, 'puzzleFailed'),
        
        useHint: () => set((state) => ({
          puzzleSession: {
            ...state.puzzleSession,
            hintsUsed: state.puzzleSession.hintsUsed + 1,
            streak: Math.max(0, state.puzzleSession.streak - 5)
          }
        }), false, 'useHint'),
        
        showSolution: () => set((state) => ({
          puzzleSession: {
            ...state.puzzleSession,
            showingSolution: true
          }
        }), false, 'showSolution'),
        
        incrementAttempts: () => set((state) => ({
          puzzleSession: { ...state.puzzleSession, attempts: state.puzzleSession.attempts + 1 }
        }), false, 'incrementAttempts'),
        
        incrementStreak: () => set((state) => ({
          puzzleSession: { ...state.puzzleSession, streak: state.puzzleSession.streak + 1 }
        }), false, 'incrementStreak'),
        
        resetStreak: () => set((state) => ({
          puzzleSession: { ...state.puzzleSession, streak: 0 }
        }), false, 'resetStreak'),
        
        resetPuzzleSession: () => set((state) => ({
          puzzleSession: {
            ...initialState.puzzleSession,
            rating: state.puzzleSession.rating,
            dailyStreak: state.puzzleSession.dailyStreak,
            streak: state.puzzleSession.streak,
            todayPuzzlesSolved: state.puzzleSession.todayPuzzlesSolved
          }
        }), false, 'resetPuzzleSession'),
        
        updateElapsedTime: () => set((state) => ({
          puzzleSession: {
            ...state.puzzleSession,
            elapsedTime: state.puzzleSession.startTime 
              ? Date.now() - state.puzzleSession.startTime 
              : 0
          }
        }), false, 'updateElapsedTime'),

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
      {
        name: 'chess-academy-storage',
        partialize: (state) => ({
          puzzleSession: {
            rating: state.puzzleSession.rating,
            dailyStreak: state.puzzleSession.dailyStreak,
            streak: state.puzzleSession.streak
          }
        })
      }
    ),
    { name: 'ChessAcademyStore' }
  )
)
