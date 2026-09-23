// ECO Opening Classification Database
// Format: { eco, name, moves (in UCI format), fen after moves }

export const ECO_DATABASE = [
  // A00-A09: Uncommon Openings
  { eco: 'A00', name: 'Polish Opening', moves: 'b2b4', fen: 'rnbqkbnr/pppppppp/8/8/1P6/8/P1PPPPPP/RNBQKBNR b KQkq b3' },
  { eco: 'A01', name: "Nimzowitsch-Larsen Attack", moves: 'b2b3', fen: 'rnbqkbnr/pppppppp/8/8/8/1P6/P1PPPPPP/RNBQKBNR b KQkq -' },
  { eco: 'A02', name: "Bird's Opening", moves: 'f2f4', fen: 'rnbqkbnr/pppppppp/8/8/5P2/8/PPPPP1PP/RNBQKBNR b KQkq f3' },
  { eco: 'A04', name: "Reti Opening", moves: 'g1f3', fen: 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq -' },
  { eco: 'A10', name: 'English Opening', moves: 'c2c4', fen: 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3' },
  
  // B00-B99: Semi-Open Games
  { eco: 'B00', name: 'Nimzowitsch Defense', moves: 'e2e4 b8c6', fen: 'r1bqkbnr/pppppppp/2n5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -' },
  { eco: 'B01', name: 'Scandinavian Defense', moves: 'e2e4 d7d5', fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6' },
  { eco: 'B02', name: "Alekhine's Defense", moves: 'e2e4 g8f6', fen: 'rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -' },
  { eco: 'B06', name: 'Modern Defense', moves: 'e2e4 g7g6', fen: 'rnbqkbnr/pppppp1p/6p1/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -' },
  { eco: 'B07', name: 'Pirc Defense', moves: 'e2e4 d7d6 d2d4 g8f6', fen: 'rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/8/PPP2PPP/RNBQKBNR w KQkq -' },
  
  // B10-B19: Caro-Kann Defense
  { eco: 'B10', name: 'Caro-Kann Defense', moves: 'e2e4 c7c6', fen: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -' },
  { eco: 'B12', name: 'Caro-Kann: Advance Variation', moves: 'e2e4 c7c6 d2d4 d7d5 e4e5', fen: 'rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq -' },
  { eco: 'B13', name: 'Caro-Kann: Exchange Variation', moves: 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5', fen: 'rnbqkbnr/pp2pppp/8/3p4/3P4/8/PPP2PPP/RNBQKBNR w KQkq -' },
  { eco: 'B15', name: 'Caro-Kann: Main Line', moves: 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4', fen: 'rnbqkbnr/pp2pppp/2p5/8/3PN3/8/PPP2PPP/R1BQKBNR b KQkq -' },
  
  // B20-B99: Sicilian Defense
  { eco: 'B20', name: 'Sicilian Defense', moves: 'e2e4 c7c5', fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6' },
  { eco: 'B21', name: 'Sicilian: Smith-Morra Gambit', moves: 'e2e4 c7c5 d2d4 c5d4 c2c3', fen: 'rnbqkbnr/pp1ppppp/8/8/3pP3/2P5/PP3PPP/RNBQKBNR b KQkq -' },
  { eco: 'B22', name: 'Sicilian: Alapin', moves: 'e2e4 c7c5 c2c3', fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR b KQkq -' },
  { eco: 'B23', name: 'Sicilian: Closed', moves: 'e2e4 c7c5 b1c3', fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq -' },
  { eco: 'B27', name: 'Sicilian: Hyperaccelerated Dragon', moves: 'e2e4 c7c5 g1f3 g7g6', fen: 'rnbqkbnr/pp1ppp1p/6p1/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -' },
  { eco: 'B30', name: 'Sicilian: Rossolimo', moves: 'e2e4 c7c5 g1f3 b8c6 f1b5', fen: 'r1bqkbnr/pp1ppppp/2n5/1Bp5/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq -' },
  { eco: 'B32', name: 'Sicilian: Open', moves: 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4', fen: 'r1bqkbnr/pp1ppppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq -' },
  { eco: 'B33', name: 'Sicilian: Sveshnikov', moves: 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5', fen: 'r1bqkb1r/pp1p1ppp/2n2n2/4p3/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq -' },
  { eco: 'B40', name: 'Sicilian: Paulsen', moves: 'e2e4 c7c5 g1f3 e7e6', fen: 'rnbqkbnr/pp1p1ppp/4p3/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -' },
  { eco: 'B50', name: 'Sicilian: Modern', moves: 'e2e4 c7c5 g1f3 d7d6', fen: 'rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -' },
  { eco: 'B54', name: 'Sicilian: Dragon', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', fen: 'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq -' },
  { eco: 'B60', name: 'Sicilian: Richter-Rauzer', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 b8c6 c1g5', fen: 'r1bqkb1r/pp2pppp/2np1n2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R b KQkq -' },
  { eco: 'B80', name: 'Sicilian: Scheveningen', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e6', fen: 'rnbqkb1r/pp3ppp/3ppn2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq -' },
  { eco: 'B90', name: 'Sicilian: Najdorf', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq -' },
  
  // C00-C19: French Defense
  { eco: 'C00', name: 'French Defense', moves: 'e2e4 e7e6', fen: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -' },
  { eco: 'C01', name: 'French: Exchange Variation', moves: 'e2e4 e7e6 d2d4 d7d5 e4d5 e6d5', fen: 'rnbqkbnr/ppp2ppp/8/3p4/3P4/8/PPP2PPP/RNBQKBNR w KQkq -' },
  { eco: 'C02', name: 'French: Advance Variation', moves: 'e2e4 e7e6 d2d4 d7d5 e4e5', fen: 'rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq -' },
  { eco: 'C03', name: 'French: Tarrasch', moves: 'e2e4 e7e6 d2d4 d7d5 b1d2', fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPPN1PPP/R1BQKBNR b KQkq -' },
  { eco: 'C10', name: 'French: Paulsen', moves: 'e2e4 e7e6 d2d4 d7d5 b1c3 b8c6', fen: 'r1bqkbnr/ppp2ppp/2n1p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR w KQkq -' },
  { eco: 'C11', name: 'French: Classical', moves: 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR w KQkq -' },
  { eco: 'C15', name: 'French: Winawer', moves: 'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4', fen: 'rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq -' },
  
  // C20-C99: Open Games (1.e4 e5)
  { eco: 'C20', name: "King's Pawn Game", moves: 'e2e4 e7e5', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6' },
  { eco: 'C21', name: 'Center Game', moves: 'e2e4 e7e5 d2d4 e5d4 d1d4', fen: 'rnbqkbnr/pppp1ppp/8/8/3QP3/8/PPP2PPP/RNB1KBNR b KQkq -' },
  { eco: 'C23', name: "Bishop's Opening", moves: 'e2e4 e7e5 f1c4', fen: 'rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq -' },
  { eco: 'C25', name: 'Vienna Game', moves: 'e2e4 e7e5 b1c3', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq -' },
  { eco: 'C30', name: "King's Gambit", moves: 'e2e4 e7e5 f2f4', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq f3' },
  { eco: 'C40', name: "King's Knight Opening", moves: 'e2e4 e7e5 g1f3', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -' },
  { eco: 'C41', name: 'Philidor Defense', moves: 'e2e4 e7e5 g1f3 d7d6', fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -' },
  { eco: 'C42', name: 'Petrov Defense', moves: 'e2e4 e7e5 g1f3 g8f6', fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -' },
  { eco: 'C44', name: 'Scotch Game', moves: 'e2e4 e7e5 g1f3 b8c6 d2d4', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq d3' },
  { eco: 'C45', name: 'Scotch Game: Classical', moves: 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4', fen: 'r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq -' },
  { eco: 'C46', name: 'Four Knights Game', moves: 'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq -' },
  { eco: 'C50', name: 'Italian Game', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq -' },
  { eco: 'C51', name: 'Evans Gambit', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq b3' },
  { eco: 'C53', name: 'Italian: Classical', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -' },
  { eco: 'C54', name: 'Italian: Giuoco Piano', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq -' },
  { eco: 'C55', name: 'Two Knights Defense', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -' },
  { eco: 'C57', name: 'Fried Liver Attack', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7', fen: 'r1bqkb1r/ppp2Npp/2n5/3np3/2B5/8/PPPP1PPP/RNBQK2R b KQkq -' },
  { eco: 'C60', name: 'Ruy Lopez', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5', fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq -' },
  { eco: 'C63', name: 'Ruy Lopez: Schliemann', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 f7f5', fen: 'r1bqkbnr/pppp2pp/2n5/1B2pp2/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq f6' },
  { eco: 'C65', name: 'Ruy Lopez: Berlin', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6', fen: 'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq -' },
  { eco: 'C68', name: 'Ruy Lopez: Exchange', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6', fen: 'r1bqkbnr/1pp2ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq -' },
  { eco: 'C78', name: 'Ruy Lopez: Morphy Defense', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1', fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq -' },
  { eco: 'C84', name: 'Ruy Lopez: Closed', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7', fen: 'r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 w kq -' },
  { eco: 'C88', name: 'Ruy Lopez: Closed, Anti-Marshall', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 e8g8 h2h3', fen: 'r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1B3N1P/PPPP1PP1/RNBQR1K1 b - -' },
  { eco: 'C89', name: 'Ruy Lopez: Marshall Attack', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 e8g8 c2c3 d7d5', fen: 'r1bq1rk1/2p1bppp/p1n2n2/1p1pp3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - d6' },
  
  // D00-D99: Closed Games (1.d4 d5)
  { eco: 'D00', name: "Queen's Pawn Game", moves: 'd2d4 d7d5', fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq d6' },
  { eco: 'D02', name: 'London System', moves: 'd2d4 d7d5 c1f4', fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq -' },
  { eco: 'D06', name: "Queen's Gambit", moves: 'd2d4 d7d5 c2c4', fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3' },
  { eco: 'D07', name: "Queen's Gambit: Chigorin", moves: 'd2d4 d7d5 c2c4 b8c6', fen: 'r1bqkbnr/ppp1pppp/2n5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -' },
  { eco: 'D10', name: "Queen's Gambit: Slav", moves: 'd2d4 d7d5 c2c4 c7c6', fen: 'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -' },
  { eco: 'D20', name: "Queen's Gambit Accepted", moves: 'd2d4 d7d5 c2c4 d5c4', fen: 'rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq -' },
  { eco: 'D30', name: "Queen's Gambit Declined", moves: 'd2d4 d7d5 c2c4 e7e6', fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -' },
  { eco: 'D35', name: 'QGD: Exchange Variation', moves: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5', fen: 'rnbqkb1r/ppp2ppp/5n2/3p4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq -' },
  { eco: 'D37', name: 'QGD: Classical', moves: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 f8e7', fen: 'rnbqk2r/ppp1bppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq -' },
  { eco: 'D43', name: 'QGD: Semi-Slav', moves: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6', fen: 'rnbqkb1r/pp3ppp/2p1pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq -' },
  
  // E00-E99: Indian Defenses
  { eco: 'E00', name: "Queen's Pawn: Indian Defense", moves: 'd2d4 g8f6', fen: 'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -' },
  { eco: 'E01', name: 'Catalan Opening', moves: 'd2d4 g8f6 c2c4 e7e6 g2g3', fen: 'rnbqkb1r/pppp1ppp/4pn2/8/2PP4/6P1/PP2PP1P/RNBQKBNR b KQkq -' },
  { eco: 'E10', name: "Queen's Pawn: Indian", moves: 'd2d4 g8f6 c2c4 e7e6 g1f3', fen: 'rnbqkb1r/pppp1ppp/4pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq -' },
  { eco: 'E11', name: 'Bogo-Indian Defense', moves: 'd2d4 g8f6 c2c4 e7e6 g1f3 f8b4', fen: 'rnbqk2r/pppp1ppp/4pn2/8/1bPP4/5N2/PP2PPPP/RNBQKB1R w KQkq -' },
  { eco: 'E12', name: "Queen's Indian Defense", moves: 'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6', fen: 'rnbqkb1r/p1pp1ppp/1p2pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq -' },
  { eco: 'E20', name: 'Nimzo-Indian Defense', moves: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4', fen: 'rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq -' },
  { eco: 'E32', name: 'Nimzo-Indian: Classical', moves: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2', fen: 'rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PPQ1PPPP/R1B1KBNR b KQkq -' },
  { eco: 'E41', name: 'Nimzo-Indian: Hubner', moves: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 c7c5', fen: 'rnbqk2r/pp1p1ppp/4pn2/2p5/1bPP4/2N1P3/PP3PPP/R1BQKBNR w KQkq c6' },
  { eco: 'E60', name: "King's Indian Defense", moves: 'd2d4 g8f6 c2c4 g7g6', fen: 'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -' },
  { eco: 'E61', name: "King's Indian: Main Line", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7', fen: 'rnbqk2r/ppppppbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq -' },
  { eco: 'E70', name: "King's Indian: Classical", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3', fen: 'rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP3PPP/R1BQKB1R b KQkq -' },
  { eco: 'E80', name: "King's Indian: Samisch", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3', fen: 'rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N2P2/PP4PP/R1BQKBNR b KQkq -' },
  { eco: 'E90', name: "King's Indian: Classical Main Line", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2', fen: 'rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ -' },
  { eco: 'E97', name: "King's Indian: Mar del Plata", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6', fen: 'r1bq1rk1/ppp2pbp/2np1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - -' }
]

// Function to find ECO code from moves
export function findECO(moves) {
  if (!moves || moves.length === 0) return null
  
  // Convert moves to UCI format if needed
  const uciMoves = moves.map(m => {
    if (typeof m === 'string') return m
    return m.from + m.to + (m.promotion || '')
  }).join(' ')
  
  // Find best match (longest matching sequence)
  let bestMatch = null
  let bestMatchLength = 0
  
  for (const entry of ECO_DATABASE) {
    const entryMoves = entry.moves.split(' ')
    const entryLength = entryMoves.length
    
    // Check if this entry matches the start of our moves
    const movesToCheck = uciMoves.split(' ').slice(0, entryLength).join(' ')
    
    if (movesToCheck === entry.moves && entryLength > bestMatchLength) {
      bestMatch = entry
      bestMatchLength = entryLength
    }
  }
  
  return bestMatch
}

// Get opening name from move history
export function getOpeningName(history) {
  const eco = findECO(history)
  return eco ? `${eco.eco}: ${eco.name}` : 'Unknown Opening'
}
