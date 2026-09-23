// Essential Endgame Positions Database
// 50 curated positions across 7 categories

export const ENDGAME_CATEGORIES = {
  kpVsK: {
    id: 'kpVsK',
    name: 'King & Pawn vs King',
    description: 'Master the fundamental pawn endgame',
    icon: 'crown',
    videoUrl: 'https://www.youtube.com/embed/JCZpviHIFvM',
    positions: [
      {
        id: 'kpk-001',
        fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1',
        objective: 'win',
        description: 'Opposition - White to move and win',
        optimalMoves: 5,
        solution: ['Kf3', 'Kd4', 'e4', 'Ke3', 'Kd3']
      },
      {
        id: 'kpk-002',
        fen: '8/8/8/8/4k3/8/4PK2/8 w - - 0 1',
        objective: 'win',
        description: 'Key squares - White to move and win',
        optimalMoves: 8,
        solution: ['Ke3', 'e4', 'Kd4']
      },
      {
        id: 'kpk-003',
        fen: '8/8/4k3/8/8/4K3/4P3/8 b - - 0 1',
        objective: 'draw',
        description: 'Opposition - Black to move and draw',
        optimalMoves: 1,
        solution: ['Ke5']
      },
      {
        id: 'kpk-004',
        fen: '8/8/8/8/8/1k6/1P6/1K6 w - - 0 1',
        objective: 'draw',
        description: 'Rook pawn - White cannot win',
        optimalMoves: 10,
        solution: ['Ka1']
      },
      {
        id: 'kpk-005',
        fen: '8/5k2/8/5K2/5P2/8/8/8 w - - 0 1',
        objective: 'win',
        description: 'Outflanking maneuver',
        optimalMoves: 6,
        solution: ['Ke5', 'Kf6', 'f5']
      },
      {
        id: 'kpk-006',
        fen: '8/8/1k6/8/1K6/1P6/8/8 w - - 0 1',
        objective: 'win',
        description: 'Knight pawn with opposition',
        optimalMoves: 5,
        solution: ['Kc4', 'b4', 'Kb4']
      },
      {
        id: 'kpk-007',
        fen: '8/8/8/8/3k4/8/3PK3/8 w - - 0 1',
        objective: 'win',
        description: 'Triangulation required',
        optimalMoves: 10,
        solution: ['Ke3', 'Kd3', 'd3', 'd4']
      }
    ]
  },
  krVsK: {
    id: 'krVsK',
    name: 'King & Rook vs King',
    description: 'The basic rook checkmate',
    icon: 'castle',
    videoUrl: 'https://www.youtube.com/embed/UVTIhxeVyoE',
    positions: [
      {
        id: 'krk-001',
        fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1',
        objective: 'win',
        description: 'Box in the king and checkmate',
        optimalMoves: 16,
        solution: ['Rh5+', 'Ke2', 'Ke3']
      },
      {
        id: 'krk-002',
        fen: '8/8/8/8/4k3/8/4K3/R7 w - - 0 1',
        objective: 'win',
        description: 'Rook on the long side',
        optimalMoves: 12,
        solution: ['Ra4+', 'Kd3', 'Kd2']
      },
      {
        id: 'krk-003',
        fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1',
        objective: 'win',
        description: 'Drive king to the edge',
        optimalMoves: 10,
        solution: ['Ra8+', 'Ke7', 'Ke2']
      },
      {
        id: 'krk-004',
        fen: '8/8/4k3/8/8/8/R7/4K3 w - - 0 1',
        objective: 'win',
        description: 'Cutting off the king',
        optimalMoves: 14,
        solution: ['Ra6+', 'Kf5', 'Kf2']
      },
      {
        id: 'krk-005',
        fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1',
        objective: 'win',
        description: 'Back rank mate in 2',
        optimalMoves: 2,
        solution: ['Ra1#']
      },
      {
        id: 'krk-006',
        fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1',
        objective: 'win',
        description: 'Staircase technique',
        optimalMoves: 12,
        solution: ['Ra5+', 'Kd4', 'Ke2']
      }
    ]
  },
  kqVsK: {
    id: 'kqVsK',
    name: 'King & Queen vs King',
    description: 'Efficient queen checkmate',
    icon: 'star',
    videoUrl: 'https://www.youtube.com/embed/jV4R3HpY2Cg',
    positions: [
      {
        id: 'kqk-001',
        fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1',
        objective: 'win',
        description: 'Queen checkmate pattern',
        optimalMoves: 10,
        solution: ['Qh5+', 'Ke4', 'Qg4+']
      },
      {
        id: 'kqk-002',
        fen: '4k3/8/8/8/8/8/8/Q3K3 w - - 0 1',
        objective: 'win',
        description: 'Avoid stalemate!',
        optimalMoves: 8,
        solution: ['Qa8+', 'Ke7', 'Qb7+']
      },
      {
        id: 'kqk-003',
        fen: '8/8/4k3/8/8/8/3Q4/4K3 w - - 0 1',
        objective: 'win',
        description: 'Restrict the king',
        optimalMoves: 8,
        solution: ['Qd5', 'Ke7', 'Ke2']
      },
      {
        id: 'kqk-004',
        fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1',
        objective: 'win',
        description: 'Checkmate in 1',
        optimalMoves: 1,
        solution: ['Qa1#']
      },
      {
        id: 'kqk-005',
        fen: '8/8/8/3k4/8/8/Q7/4K3 w - - 0 1',
        objective: 'win',
        description: 'Knight\'s move technique',
        optimalMoves: 6,
        solution: ['Qc4+', 'Kd6', 'Kd2']
      }
    ]
  },
  kbnVsK: {
    id: 'kbnVsK',
    name: 'King, Bishop & Knight vs King',
    description: 'The most difficult basic checkmate',
    icon: 'target',
    videoUrl: 'https://www.youtube.com/embed/Y6B_FW5DLLg',
    positions: [
      {
        id: 'kbn-001',
        fen: '8/8/8/4k3/8/8/8/4KBN1 w - - 0 1',
        objective: 'win',
        description: 'Drive king to corner of bishop color',
        optimalMoves: 33,
        solution: ['Bf2', 'Ne2', 'Kd2']
      },
      {
        id: 'kbn-002',
        fen: 'k7/8/1K6/8/8/8/2B5/6N1 w - - 0 1',
        objective: 'win',
        description: 'Finish the checkmate',
        optimalMoves: 5,
        solution: ['Ne2', 'Bb3', 'Nc3#']
      },
      {
        id: 'kbn-003',
        fen: '8/8/1k6/8/8/2K5/2B5/6N1 w - - 0 1',
        objective: 'win',
        description: 'W maneuver',
        optimalMoves: 20,
        solution: ['Kc4', 'Bb3', 'Ne2']
      },
      {
        id: 'kbn-004',
        fen: '8/8/8/8/3k4/8/3BK3/6N1 w - - 0 1',
        objective: 'win',
        description: 'Control key squares',
        optimalMoves: 25,
        solution: ['Nf3+', 'Bc3', 'Kd3']
      }
    ]
  },
  rookEndgames: {
    id: 'rookEndgames',
    name: 'Rook Endgames',
    description: 'The most common endgame type',
    icon: 'columns',
    videoUrl: 'https://www.youtube.com/embed/X_eMnPVb1zY',
    positions: [
      {
        id: 're-001',
        fen: '8/8/8/5k2/R7/4K3/5P2/5r2 w - - 0 1',
        objective: 'win',
        description: 'Lucena position - building a bridge',
        optimalMoves: 10,
        solution: ['Rd4', 'Ke3', 'Rd1']
      },
      {
        id: 're-002',
        fen: '1r6/8/8/5k2/5P2/4K3/8/R7 w - - 0 1',
        objective: 'draw',
        description: 'Philidor position - passive defense',
        optimalMoves: 5,
        solution: ['Ra6']
      },
      {
        id: 're-003',
        fen: '8/8/8/R4k2/5p2/5K2/8/5r2 b - - 0 1',
        objective: 'draw',
        description: 'Third rank defense',
        optimalMoves: 3,
        solution: ['Rf3+', 'Kg2', 'Ra3']
      },
      {
        id: 're-004',
        fen: '8/8/5k2/R7/8/4K3/4P3/4r3 w - - 0 1',
        objective: 'win',
        description: 'Rook behind the pawn',
        optimalMoves: 15,
        solution: ['Ra8', 'Kf3', 'e3']
      },
      {
        id: 're-005',
        fen: '8/5pk1/5R2/8/8/8/4K3/8 w - - 0 1',
        objective: 'draw',
        description: 'Frontal defense with f-pawn',
        optimalMoves: 10,
        solution: ['Rf1', 'Ke3', 'Rf3+']
      },
      {
        id: 're-006',
        fen: '8/R7/8/5pk1/8/8/4K3/6r1 b - - 0 1',
        objective: 'win',
        description: 'Active rook position',
        optimalMoves: 20,
        solution: ['f4', 'Kf3', 'Rf1+']
      },
      {
        id: 're-007',
        fen: '8/8/5k2/8/4R3/5K2/4p3/8 w - - 0 1',
        objective: 'draw',
        description: 'Rook vs pawn - can White draw?',
        optimalMoves: 5,
        solution: ['Re1']
      },
      {
        id: 're-008',
        fen: '8/8/8/3k4/3P4/3K4/8/r7 b - - 0 1',
        objective: 'draw',
        description: 'Rook vs passed pawn',
        optimalMoves: 8,
        solution: ['Ra4', 'Rd1', 'Kc4']
      }
    ]
  },
  pawnEndgames: {
    id: 'pawnEndgames',
    name: 'Pawn Endgames',
    description: 'King and pawn technique',
    icon: 'square',
    videoUrl: 'https://www.youtube.com/embed/LEK9-sDZdKM',
    positions: [
      {
        id: 'pe-001',
        fen: '8/8/3k4/8/3KP3/8/8/8 w - - 0 1',
        objective: 'win',
        description: 'Distant opposition',
        optimalMoves: 10,
        solution: ['e5+', 'Ke6', 'Ke4']
      },
      {
        id: 'pe-002',
        fen: '8/8/8/3pk3/3P4/3K4/8/8 w - - 0 1',
        objective: 'win',
        description: 'Outflanking',
        optimalMoves: 12,
        solution: ['Kc4', 'Ke4', 'Kb5']
      },
      {
        id: 'pe-003',
        fen: '8/8/2k5/8/2PK4/8/8/8 w - - 0 1',
        objective: 'win',
        description: 'Opposition on the file',
        optimalMoves: 8,
        solution: ['Kd5', 'Kc5', 'c5']
      },
      {
        id: 'pe-004',
        fen: '8/6k1/8/4K3/4P3/8/8/8 w - - 0 1',
        objective: 'win',
        description: 'Shouldering',
        optimalMoves: 10,
        solution: ['Kf5', 'Kf7', 'e5']
      },
      {
        id: 'pe-005',
        fen: '8/p7/8/P7/1k6/8/8/1K6 w - - 0 1',
        objective: 'draw',
        description: 'Breakthrough impossible',
        optimalMoves: 5,
        solution: ['Ka2', 'Kc4', 'Ka3']
      },
      {
        id: 'pe-006',
        fen: '8/8/8/1p1p4/1PkP4/2p5/2K5/8 w - - 0 1',
        objective: 'draw',
        description: 'Pawn breakthrough defense',
        optimalMoves: 8,
        solution: ['Kb1', 'Kb3', 'Ka1']
      },
      {
        id: 'pe-007',
        fen: '8/8/4k3/8/p3K3/P7/8/8 w - - 0 1',
        objective: 'draw',
        description: 'Corresponding squares',
        optimalMoves: 10,
        solution: ['Kd4', 'Kf5', 'Kd3']
      }
    ]
  },
  bishopEndgames: {
    id: 'bishopEndgames',
    name: 'Bishop Endgames',
    description: 'Same and opposite colored bishops',
    icon: 'triangle',
    videoUrl: 'https://www.youtube.com/embed/BRbHAJLb2ns',
    positions: [
      {
        id: 'be-001',
        fen: '8/8/4k3/8/4B3/4K3/4P3/8 w - - 0 1',
        objective: 'win',
        description: 'Bishop helps pawn promotion',
        optimalMoves: 12,
        solution: ['Kd4', 'Bf5', 'e4']
      },
      {
        id: 'be-002',
        fen: '8/8/4k3/4p3/4K3/4B3/8/8 w - - 0 1',
        objective: 'win',
        description: 'Wrong color bishop?',
        optimalMoves: 15,
        solution: ['Bd4', 'Kf5', 'Kxe5']
      },
      {
        id: 'be-003',
        fen: '8/8/8/3k4/8/2B1K3/8/5b2 w - - 0 1',
        objective: 'draw',
        description: 'Opposite colored bishops',
        optimalMoves: 5,
        solution: ['Bd4', 'Ke4', 'Be3']
      },
      {
        id: 'be-004',
        fen: '8/8/4k3/3pP3/3K4/8/8/4B3 w - - 0 1',
        objective: 'win',
        description: 'Outside passed pawn with bishop',
        optimalMoves: 10,
        solution: ['Ba5', 'Kf5', 'Kxd5']
      },
      {
        id: 'be-005',
        fen: '8/5k2/8/2b2P2/8/3K4/8/8 b - - 0 1',
        objective: 'draw',
        description: 'Bishop sacrifice to draw',
        optimalMoves: 5,
        solution: ['Ke7', 'Bb6', 'Bf2']
      },
      {
        id: 'be-006',
        fen: '8/8/5k2/8/B7/8/5PP1/6K1 w - - 0 1',
        objective: 'win',
        description: 'Two pawns with bishop',
        optimalMoves: 15,
        solution: ['Bd7', 'f3', 'g4']
      }
    ]
  }
}

// Get all categories as an array
export function getAllCategories() {
  return Object.values(ENDGAME_CATEGORIES)
}

// Get random position from a category
export function getRandomPosition(categoryId) {
  const category = ENDGAME_CATEGORIES[categoryId]
  if (!category) return null
  const positions = category.positions
  return positions[Math.floor(Math.random() * positions.length)]
}

// Get all positions for a category
export function getPositionsForCategory(categoryId) {
  const category = ENDGAME_CATEGORIES[categoryId]
  return category ? category.positions : []
}

// Get total position count
export function getTotalPositionCount() {
  return Object.values(ENDGAME_CATEGORIES).reduce(
    (total, cat) => total + cat.positions.length, 0
  )
}
