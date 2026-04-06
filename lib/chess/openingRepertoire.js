// Pre-loaded Opening Repertoire Trees
// Each tree contains lines with moves and expected responses

export const OPENING_REPERTOIRES = {
  white: {
    // Italian Game Repertoire
    italian: {
      name: 'Italian Game',
      eco: 'C50-C54',
      description: 'Classical opening leading to rich middlegame positions',
      moves: [
        { move: 'e2e4', expected: ['e7e5', 'c7c5', 'e7e6', 'c7c6'] },
        { move: 'g1f3', expected: ['b8c6', 'g8f6', 'd7d6'] },
        { move: 'f1c4', expected: ['f8c5', 'g8f6', 'f8e7'] }
      ],
      lines: [
        {
          id: 'italian-main',
          name: 'Main Line',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4'],
          notes: 'Central control with d4 push'
        },
        {
          id: 'italian-giuoco-piano',
          name: 'Giuoco Piano',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'd2d3', 'g8f6', 'c2c3'],
          notes: 'Slow buildup, solid center'
        },
        {
          id: 'italian-evans',
          name: 'Evans Gambit',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4', 'c2c3', 'b4a5', 'd2d4'],
          notes: 'Aggressive gambit for rapid development'
        }
      ]
    },
    // Ruy Lopez Repertoire  
    ruyLopez: {
      name: 'Ruy Lopez',
      eco: 'C60-C99',
      description: 'The Spanish Opening - one of the oldest and most analyzed',
      moves: [
        { move: 'e2e4', expected: ['e7e5'] },
        { move: 'g1f3', expected: ['b8c6'] },
        { move: 'f1b5', expected: ['a7a6', 'g8f6', 'f7f5'] }
      ],
      lines: [
        {
          id: 'ruy-morphy',
          name: 'Morphy Defense',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'e8g8'],
          notes: 'Main line, solid for Black'
        },
        {
          id: 'ruy-berlin',
          name: 'Berlin Defense',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6', 'e1g1', 'f6e4', 'd2d4', 'f8e7'],
          notes: 'Known as the Berlin Wall - very solid'
        },
        {
          id: 'ruy-exchange',
          name: 'Exchange Variation',
          moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6', 'd7c6', 'e1g1'],
          notes: 'Simplifies to favorable endgame'
        }
      ]
    }
  },
  black: {
    // Sicilian Defense (vs 1.e4)
    sicilian: {
      name: 'Sicilian Defense',
      eco: 'B20-B99',
      description: 'Fighting defense against 1.e4',
      moves: [
        { move: 'c7c5', expected: ['g1f3', 'd2d4', 'b1c3', 'c2c3'] }
      ],
      lines: [
        {
          id: 'sicilian-najdorf',
          name: 'Najdorf Variation',
          moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'],
          notes: 'Most popular Sicilian, very flexible'
        },
        {
          id: 'sicilian-dragon',
          name: 'Dragon Variation',
          moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'g7g6'],
          notes: 'Fianchetto bishop, sharp positions'
        },
        {
          id: 'sicilian-sveshnikov',
          name: 'Sveshnikov Variation',
          moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e5'],
          notes: 'Active play despite doubled pawns'
        }
      ]
    },
    // French Defense (vs 1.e4)
    french: {
      name: 'French Defense',
      eco: 'C00-C19',
      description: 'Solid defense with counterattacking chances',
      moves: [
        { move: 'e7e6', expected: ['d2d4'] }
      ],
      lines: [
        {
          id: 'french-winawer',
          name: 'Winawer Variation',
          moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'f8b4', 'e4e5', 'c7c5', 'a2a3', 'b4c3', 'b2c3'],
          notes: 'Complex pawn structure, active play'
        },
        {
          id: 'french-classical',
          name: 'Classical Variation',
          moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'g8f6', 'c1g5', 'f8e7'],
          notes: 'Solid development'
        },
        {
          id: 'french-advance',
          name: 'vs Advance Variation',
          moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5', 'c7c5', 'c2c3', 'b8c6', 'g1f3', 'd8b6'],
          notes: 'Attack d4 pawn'
        }
      ]
    },
    // Caro-Kann Defense (vs 1.e4)
    caroKann: {
      name: 'Caro-Kann Defense',
      eco: 'B10-B19',
      description: 'Solid and reliable defense',
      moves: [
        { move: 'c7c6', expected: ['d2d4'] }
      ],
      lines: [
        {
          id: 'caro-classical',
          name: 'Classical Variation',
          moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'c8f5', 'e4g3', 'f5g6'],
          notes: 'Main line, develop bishop outside pawn chain'
        },
        {
          id: 'caro-advance',
          name: 'vs Advance Variation',
          moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'g1f3', 'e7e6', 'f1e2', 'c6c5'],
          notes: 'Counter the center'
        }
      ]
    },
    // King's Indian Defense (vs 1.d4)
    kingsIndian: {
      name: "King's Indian Defense",
      eco: 'E60-E99',
      description: 'Hypermodern defense with kingside attack potential',
      moves: [
        { move: 'g8f6', expected: ['c2c4'] },
        { move: 'g7g6', expected: ['b1c3'] },
        { move: 'f8g7', expected: ['e2e4'] }
      ],
      lines: [
        {
          id: 'kid-classical',
          name: 'Classical Variation',
          moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2', 'e7e5'],
          notes: 'Main battleground, kingside vs queenside'
        },
        {
          id: 'kid-samisch',
          name: 'vs Samisch Variation',
          moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f2f3', 'e8g8', 'c1e3', 'e7e5'],
          notes: 'Fight for center control'
        },
        {
          id: 'kid-four-pawns',
          name: 'vs Four Pawns Attack',
          moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f2f4', 'e8g8', 'g1f3', 'c7c5'],
          notes: 'Undermining the center'
        }
      ]
    },
    // Nimzo-Indian Defense (vs 1.d4)
    nimzoIndian: {
      name: 'Nimzo-Indian Defense',
      eco: 'E20-E59',
      description: 'Flexible defense controlling e4',
      moves: [
        { move: 'g8f6', expected: ['c2c4'] },
        { move: 'e7e6', expected: ['b1c3'] },
        { move: 'f8b4', expected: ['d1c2', 'e2e3', 'c1d2'] }
      ],
      lines: [
        {
          id: 'nimzo-classical',
          name: 'Classical Variation',
          moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'd1c2', 'e8g8', 'a2a3', 'b4c3', 'c2c3'],
          notes: 'White avoids doubled pawns'
        },
        {
          id: 'nimzo-rubinstein',
          name: 'Rubinstein Variation',
          moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'e2e3', 'e8g8', 'f1d3', 'd7d5', 'g1f3'],
          notes: 'Solid setup for both sides'
        },
        {
          id: 'nimzo-samisch',
          name: 'vs Samisch Variation',
          moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'a2a3', 'b4c3', 'b2c3', 'c7c5'],
          notes: 'Accept doubled pawns, gain bishop pair'
        }
      ]
    }
  }
}

// Get all lines from a repertoire
export function getAllLines(repertoire) {
  const lines = []
  
  Object.values(repertoire).forEach(opening => {
    if (opening.lines) {
      opening.lines.forEach(line => {
        lines.push({
          ...line,
          openingName: opening.name,
          eco: opening.eco
        })
      })
    }
  })
  
  return lines
}

// Get all lines for a color
export function getLinesForColor(color) {
  const repertoire = color === 'white' 
    ? OPENING_REPERTOIRES.white 
    : OPENING_REPERTOIRES.black
  return getAllLines(repertoire)
}

// Find line by ID
export function findLineById(id) {
  for (const color of ['white', 'black']) {
    const repertoire = OPENING_REPERTOIRES[color]
    for (const opening of Object.values(repertoire)) {
      if (opening.lines) {
        const line = opening.lines.find(l => l.id === id)
        if (line) return { ...line, openingName: opening.name, color }
      }
    }
  }
  return null
}

// Parse PGN to extract repertoire lines
export function parsePGNToLines(pgn) {
  const lines = []
  // Simple PGN parser for repertoire format
  const games = pgn.split(/\[Event/g).filter(g => g.trim())
  
  games.forEach((game, index) => {
    const movesMatch = game.match(/\]\s*\n\s*\n([^\[]+)/)
    if (movesMatch) {
      const movesText = movesMatch[1]
        .replace(/\{[^}]*\}/g, '') // Remove comments
        .replace(/\d+\./g, '') // Remove move numbers
        .replace(/\s+/g, ' ') // Normalize whitespace
        .trim()
      
      const moves = movesText.split(' ').filter(m => m && m !== '*' && !m.includes('-'))
      
      if (moves.length > 0) {
        lines.push({
          id: `imported-${Date.now()}-${index}`,
          name: `Imported Line ${index + 1}`,
          moves: moves,
          notes: 'Imported from PGN'
        })
      }
    }
  })
  
  return lines
}
