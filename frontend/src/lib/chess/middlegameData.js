// Middlegame Strategy Positions Database
// 8 themes with curated positions and MCQ drills

export const MIDDLEGAME_THEMES = {
  pawnStructure: {
    id: 'pawnStructure',
    name: 'Pawn Structure',
    description: 'Understanding isolated, doubled, backward, and passed pawns',
    icon: 'grid',
    positions: [
      {
        id: 'ps-001',
        fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 10',
        theme: 'isolated d-pawn',
        question: 'White has an isolated d-pawn. What is the best strategic plan?',
        options: [
          { id: 'a', text: 'Push d4-d5 to activate the pawn', correct: false },
          { id: 'b', text: 'Use the pawn as a battering ram and attack the kingside', correct: true },
          { id: 'c', text: 'Trade all pieces to reach a favorable endgame', correct: false },
          { id: 'd', text: 'Move the king to the center immediately', correct: false }
        ],
        explanation: 'With an isolated d-pawn, you should use it as a dynamic asset in the middlegame, supporting piece activity and kingside attacks. Trading pieces would leave you worse in the endgame.'
      },
      {
        id: 'ps-002',
        fen: 'r2q1rk1/1pp2ppp/p1n1bn2/4p3/4P3/1NN1BP2/PPPQ2PP/R3KB1R w KQ - 0 10',
        theme: 'pawn majority',
        question: 'White has a queenside pawn majority. What is the correct plan?',
        options: [
          { id: 'a', text: 'Advance the queenside pawns to create a passed pawn', correct: true },
          { id: 'b', text: 'Focus all pieces on the kingside attack', correct: false },
          { id: 'c', text: 'Exchange queens to reach an endgame', correct: false },
          { id: 'd', text: 'Blockade your own pawns to create a fortress', correct: false }
        ],
        explanation: 'A queenside pawn majority should be advanced to create a passed pawn. This is especially strong in endgames but the advance should begin in the middlegame.'
      },
      {
        id: 'ps-003',
        fen: 'r1bqkb1r/pp2pppp/2n2n2/2pp4/3P4/2N2N2/PPP1PPPP/R1BQKB1R w KQkq - 0 5',
        theme: 'pawn tension',
        question: 'There is central pawn tension. What should White do?',
        options: [
          { id: 'a', text: 'Maintain the tension and develop pieces', correct: true },
          { id: 'b', text: 'Immediately capture on c5', correct: false },
          { id: 'c', text: 'Push e2-e4 to open the center', correct: false },
          { id: 'd', text: 'Retreat the knight from c3', correct: false }
        ],
        explanation: 'Maintaining tension forces your opponent to make a decision. Premature resolution often benefits the opponent.'
      }
    ]
  },
  pieceActivity: {
    id: 'pieceActivity',
    name: 'Piece Activity',
    description: 'Maximizing the potential of your pieces',
    icon: 'zap',
    positions: [
      {
        id: 'pa-001',
        fen: 'r2qkb1r/ppp2ppp/2n1bn2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 6',
        theme: 'piece coordination',
        question: 'How should White improve piece coordination?',
        options: [
          { id: 'a', text: 'Castle and connect the rooks', correct: true },
          { id: 'b', text: 'Push pawns forward immediately', correct: false },
          { id: 'c', text: 'Exchange knights', correct: false },
          { id: 'd', text: 'Move the queen to the kingside', correct: false }
        ],
        explanation: 'Castling improves king safety and connects the rooks, which is fundamental for piece coordination.'
      },
      {
        id: 'pa-002',
        fen: 'r1bq1rk1/pp3ppp/2n1pn2/2pp4/1bPP4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 8',
        theme: 'bad bishop',
        question: 'Black has a potentially bad light-squared bishop. What should Black aim for?',
        options: [
          { id: 'a', text: 'Exchange the bad bishop for a knight', correct: true },
          { id: 'b', text: 'Keep all pieces on the board', correct: false },
          { id: 'c', text: 'Block the center completely', correct: false },
          { id: 'd', text: 'Attack on the kingside immediately', correct: false }
        ],
        explanation: 'Trading a bad bishop for an active knight improves your position. The bishop is blocked by its own pawns on light squares.'
      },
      {
        id: 'pa-003',
        fen: 'r4rk1/pp2ppbp/2np1np1/q7/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 10',
        theme: 'rook activity',
        question: 'How should White activate the rooks?',
        options: [
          { id: 'a', text: 'Castle queenside and use the open d-file', correct: true },
          { id: 'b', text: 'Castle kingside and attack on the h-file', correct: false },
          { id: 'c', text: 'Keep the king in the center', correct: false },
          { id: 'd', text: 'Double rooks on the a-file', correct: false }
        ],
        explanation: 'The d-file is open and queenside castling allows immediate rook activity on this file.'
      }
    ]
  },
  weakSquares: {
    id: 'weakSquares',
    name: 'Weak Squares',
    description: 'Identifying and exploiting weak squares',
    icon: 'target',
    positions: [
      {
        id: 'ws-001',
        fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 10',
        theme: 'd5 outpost',
        question: 'What is the key weakness in Black\'s position?',
        options: [
          { id: 'a', text: 'The d5 square is weak', correct: true },
          { id: 'b', text: 'The a7 pawn is weak', correct: false },
          { id: 'c', text: 'The king is exposed', correct: false },
          { id: 'd', text: 'The queenside is undeveloped', correct: false }
        ],
        explanation: 'After ...g6, Black can never play ...e6, making d5 a permanent weakness that White should occupy with a knight.'
      },
      {
        id: 'ws-002',
        fen: 'r1bq1rk1/ppp1ppbp/2n3p1/3n4/3P4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 0 9',
        theme: 'light square weakness',
        question: 'Black has light square weaknesses. How should White exploit them?',
        options: [
          { id: 'a', text: 'Trade the dark-squared bishop', correct: false },
          { id: 'b', text: 'Place pieces on light squares like e4, d5', correct: true },
          { id: 'c', text: 'Attack on the queenside', correct: false },
          { id: 'd', text: 'Push h4-h5', correct: false }
        ],
        explanation: 'With the fianchettoed bishop on g7, Black\'s light squares are weak. White should place pieces on e4 and d5.'
      }
    ]
  },
  outpost: {
    id: 'outpost',
    name: 'Outpost',
    description: 'Using outposts for piece dominance',
    icon: 'flag',
    positions: [
      {
        id: 'op-001',
        fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 10',
        theme: 'knight outpost',
        question: 'Where should White place a knight?',
        options: [
          { id: 'a', text: 'On d5', correct: true },
          { id: 'b', text: 'On f5', correct: false },
          { id: 'c', text: 'On e2', correct: false },
          { id: 'd', text: 'On b3', correct: false }
        ],
        explanation: 'Nd5 is an ideal outpost - it cannot be attacked by pawns and controls key squares.'
      },
      {
        id: 'op-002',
        fen: 'r2qkb1r/pp1n1ppp/4pn2/2ppP3/3P4/2N2N2/PPP2PPP/R1BQKB1R w KQkq - 0 7',
        theme: 'creating outpost',
        question: 'How can White create an outpost on e5?',
        options: [
          { id: 'a', text: 'Play f4 to support a knight on e5', correct: true },
          { id: 'b', text: 'Exchange on d5', correct: false },
          { id: 'c', text: 'Castle immediately', correct: false },
          { id: 'd', text: 'Play Bg5', correct: false }
        ],
        explanation: 'f4 supports a knight on e5, creating a permanent outpost that Black cannot challenge with pawns.'
      }
    ]
  },
  kingSafety: {
    id: 'kingSafety',
    name: 'King Safety',
    description: 'Evaluating and exploiting king safety',
    icon: 'shield',
    positions: [
      {
        id: 'ks-001',
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w - - 0 7',
        theme: 'pawn storm',
        question: 'Black has castled kingside. What is White\'s best attacking plan?',
        options: [
          { id: 'a', text: 'Launch a pawn storm with h4-h5', correct: false },
          { id: 'b', text: 'Build up pieces before attacking', correct: true },
          { id: 'c', text: 'Trade queens immediately', correct: false },
          { id: 'd', text: 'Castle queenside', correct: false }
        ],
        explanation: 'In a closed position, piece buildup is more important than premature pawn storms. Ng5, Qf3, and piece coordination come first.'
      },
      {
        id: 'ks-002',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 4 5',
        theme: 'castling urgency',
        question: 'What should White prioritize?',
        options: [
          { id: 'a', text: 'Castle kingside immediately', correct: true },
          { id: 'b', text: 'Attack with Ng5', correct: false },
          { id: 'c', text: 'Push d4', correct: false },
          { id: 'd', text: 'Develop the queen', correct: false }
        ],
        explanation: 'King safety is paramount. Castle first, attack later.'
      }
    ]
  },
  initiative: {
    id: 'initiative',
    name: 'Initiative',
    description: 'Seizing and maintaining the initiative',
    icon: 'trending-up',
    positions: [
      {
        id: 'in-001',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        theme: 'development lead',
        question: 'White has a development lead. What is the best continuation?',
        options: [
          { id: 'a', text: 'Continue developing with Nc3 or d3', correct: true },
          { id: 'b', text: 'Attack immediately with Ng5', correct: false },
          { id: 'c', text: 'Exchange pieces', correct: false },
          { id: 'd', text: 'Play defensively with d3', correct: false }
        ],
        explanation: 'Maintain the initiative by completing development. Premature attacks can backfire.'
      },
      {
        id: 'in-002',
        fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 8',
        theme: 'creating threats',
        question: 'How should White maintain the initiative?',
        options: [
          { id: 'a', text: 'Create threats with moves like dxe5 or Ne5', correct: true },
          { id: 'b', text: 'Play passively with a3', correct: false },
          { id: 'c', text: 'Exchange all pieces', correct: false },
          { id: 'd', text: 'Move the king', correct: false }
        ],
        explanation: 'Maintaining initiative means constantly creating threats that your opponent must respond to.'
      }
    ]
  },
  exchangeSacrifice: {
    id: 'exchangeSacrifice',
    name: 'Exchange Sacrifice',
    description: 'When to sacrifice the exchange',
    icon: 'repeat',
    positions: [
      {
        id: 'es-001',
        fen: 'r4rk1/pp2ppbp/2np1np1/q7/3NP3/2N1BP2/PPPQ2PP/2KR3R w - - 0 12',
        theme: 'exchange for knight',
        question: 'Should White consider Rxd6?',
        options: [
          { id: 'a', text: 'Yes, the knight on d5 would dominate', correct: true },
          { id: 'b', text: 'No, material is sacred', correct: false },
          { id: 'c', text: 'Only if immediately winning', correct: false },
          { id: 'd', text: 'Wait for a better moment', correct: false }
        ],
        explanation: 'Exchange sacrifices for dominant knights are a classic motif, especially in Sicilian positions.'
      }
    ]
  },
  fortress: {
    id: 'fortress',
    name: 'Fortress',
    description: 'Building impregnable defensive positions',
    icon: 'home',
    positions: [
      {
        id: 'fo-001',
        fen: '8/8/4k3/3p4/3K4/8/5B2/8 w - - 0 1',
        theme: 'wrong color bishop',
        question: 'Can White win this position?',
        options: [
          { id: 'a', text: 'Yes, the bishop controls the queening square', correct: false },
          { id: 'b', text: 'No, it is a fortress - wrong color bishop', correct: true },
          { id: 'c', text: 'Yes, with precise play', correct: false },
          { id: 'd', text: 'It depends on who moves first', correct: false }
        ],
        explanation: 'This is a classic fortress - the bishop cannot control the queening square (a8 is dark, bishop is light-squared).'
      }
    ]
  }
}

// Get all themes as an array
export function getAllThemes() {
  return Object.values(MIDDLEGAME_THEMES)
}

// Get random position from a theme
export function getRandomPosition(themeId) {
  const theme = MIDDLEGAME_THEMES[themeId]
  if (!theme) return null
  const positions = theme.positions
  return positions[Math.floor(Math.random() * positions.length)]
}

// Get all positions for a theme
export function getPositionsForTheme(themeId) {
  const theme = MIDDLEGAME_THEMES[themeId]
  return theme ? theme.positions : []
}
