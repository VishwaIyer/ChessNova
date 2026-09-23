// Pre-loaded Opening Repertoire Trees
// Each tree contains lines with moves and expected responses
import { Chess } from 'chess.js'

export const OPENING_REPERTOIRES = {
  white: {
    ruyLopez: {
      name: 'Ruy López (Spanish Opening)',
      eco: 'C60-C99',
      description: 'The Spanish Opening - one of the oldest and most analyzed',
      lines: [
        { id: 'ruy-morphy', name: 'Morphy Defence', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'] },
        { id: 'ruy-marshall', name: 'Marshall Attack', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'e8g8', 'c2c3', 'd7d5'] },
        { id: 'ruy-chigorin', name: 'Chigorin Defence', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'c6a5'] },
        { id: 'ruy-breyer', name: 'Breyer Variation', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'e8g8', 'h2h3', 'c6b8'] },
        { id: 'ruy-berlin', name: 'Berlin Defence', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6'] },
        { id: 'ruy-schliemann', name: 'Schliemann Gambit', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'f7f5'] },
        { id: 'ruy-exchange', name: 'Exchange Variation', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6'] }
      ]
    },
    italian: {
      name: 'Italian Game',
      eco: 'C50-C59',
      description: 'Classical opening leading to rich middlegame positions',
      lines: [
        { id: 'ita-giuoco-piano', name: 'Giuoco Piano', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3'] },
        { id: 'ita-giuoco-pianissimo', name: 'Giuoco Pianissimo', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'd2d3'] },
        { id: 'ita-evans', name: 'Evans Gambit', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4'] },
        { id: 'ita-two-knights', name: 'Two Knights Defence', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'] },
        { id: 'ita-hungarian', name: 'Hungarian Defence', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8e7'] }
      ]
    },
    scotch: {
      name: 'Scotch Game',
      eco: 'C44-C45',
      description: 'Immediate central challenge',
      lines: [
        { id: 'sco-gambit', name: 'Scotch Gambit', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f1c4'] },
        { id: 'sco-mieses', name: 'Mieses Variation', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'd4c6'] },
        { id: 'sco-schmidt', name: 'Schmidt Variation', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'b1c3'] },
        { id: 'sco-classical', name: 'Classical (Steinitz)', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'f8c5'] }
      ]
    },
    kingsGambit: {
      name: "King's Gambit",
      eco: 'C30-C39',
      description: 'Aggressive 19th century romantic chess',
      lines: [
        { id: 'kg-kga', name: "King's Gambit Accepted (KGA)", moves: ['e2e4', 'e7e5', 'f2f4', 'e5f4'] },
        { id: 'kg-fischer', name: 'Fischer Defence', moves: ['e2e4', 'e7e5', 'f2f4', 'e5f4', 'g1f3', 'd7d6'] },
        { id: 'kg-kgd', name: "King's Gambit Declined (KGD)", moves: ['e2e4', 'e7e5', 'f2f4', 'f8c5'] },
        { id: 'kg-falkbeer', name: 'Falkbeer Counter-Gambit', moves: ['e2e4', 'e7e5', 'f2f4', 'd7d5'] }
      ]
    },
    fourKnights: {
      name: 'Four Knights Game',
      eco: 'C46-C49',
      description: 'Solid, classical development',
      lines: [
        { id: 'fk-spanish', name: 'Spanish (Rubinstein)', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6', 'f1b5', 'c6d4'] },
        { id: 'fk-scotch', name: 'Scotch Four Knights', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6', 'd2d4'] },
        { id: 'fk-double-spanish', name: 'Double Spanish', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6', 'f1b5', 'f8b4'] }
      ]
    },
    queensGambit: {
      name: "Queen's Gambit",
      eco: 'D06-D69',
      description: 'The premier 1.d4 opening',
      lines: [
        { id: 'qg-qga', name: "Queen's Gambit Accepted (QGA)", moves: ['d2d4', 'd7d5', 'c2c4', 'd5c4'] },
        { id: 'qg-qgd', name: "Queen's Gambit Declined (QGD)", moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6'] },
        { id: 'qg-slav', name: 'Slav Defence', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6'] },
        { id: 'qg-semi-slav', name: 'Semi-Slav', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6'] },
        { id: 'qg-tarrasch', name: 'Tarrasch Defence', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'c7c5'] },
        { id: 'qg-albin', name: 'Albin Counter-Gambit', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e5'] },
        { id: 'qg-exchange', name: 'Exchange Variation', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c4d5'] }
      ]
    },
    london: {
      name: 'London System',
      eco: 'D02-D05',
      description: 'Solid setup independent of Black\'s response',
      lines: [
        { id: 'lon-classical', name: 'Classical London', moves: ['d2d4', 'd7d5', 'g1f3', 'g8f6', 'c1f4'] },
        { id: 'lon-kid', name: "London vs King's Indian", moves: ['d2d4', 'g8f6', 'g1f3', 'g7g6', 'c1f4'] },
        { id: 'lon-jobava', name: 'Jobava London', moves: ['d2d4', 'd7d5', 'b1c3', 'g8f6', 'c1f4'] }
      ]
    },
    kia: {
      name: "King's Indian Attack (KIA)",
      eco: 'A07-A08',
      description: 'White plays the King\'s Indian colors reversed',
      lines: [
        { id: 'kia-french', name: 'vs French setup', moves: ['e2e4', 'e7e6', 'd2d3', 'd7d5', 'b1d2'] },
        { id: 'kia-caro', name: 'vs Caro-Kann setup', moves: ['e2e4', 'c7c6', 'd2d3', 'd7d5', 'b1d2'] }
      ]
    },
    english: {
      name: 'English Opening',
      eco: 'A10-A39',
      description: 'Flank opening asserting central control from c4',
      lines: [
        { id: 'eng-sym', name: 'Symmetrical English', moves: ['c2c4', 'c7c5'] },
        { id: 'eng-rev-sicilian', name: 'Reversed Sicilian', moves: ['c2c4', 'e7e5'] },
        { id: 'eng-kid', name: 'English vs KID', moves: ['c2c4', 'g8f6', 'b1c3', 'g7g6'] },
        { id: 'eng-four-knights', name: 'Four Knights English', moves: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g1f3', 'b8c6'] }
      ]
    },
    reti: {
      name: 'Réti Opening',
      eco: 'A04-A09',
      description: 'Hypermodern flank opening',
      lines: [
        { id: 'reti-gambit', name: 'Réti Gambit', moves: ['g1f3', 'd7d5', 'c2c4', 'd5c4'] },
        { id: 'reti-slav', name: 'Réti vs Slav', moves: ['g1f3', 'd7d5', 'c2c4', 'c7c6'] },
        { id: 'reti-kid', name: "King's Indian Réti", moves: ['g1f3', 'g8f6', 'g2g3', 'g7g6'] }
      ]
    },
    trompowsky: {
      name: 'Trompowsky Attack',
      eco: 'A45',
      description: 'Early bishop sortie to sidestep main lines',
      lines: [
        { id: 'tromp-classical', name: 'Classical Response', moves: ['d2d4', 'g8f6', 'c1g5', 'e7e6'] },
        { id: 'tromp-poisoned', name: 'Poisoned Pawn', moves: ['d2d4', 'g8f6', 'c1g5', 'c7c5', 'd4d5', 'd8b6', 'b1c3', 'b6b2'] },
        { id: 'tromp-ne4', name: '2...Ne4 line', moves: ['d2d4', 'g8f6', 'c1g5', 'f6e4'] }
      ]
    },
    bird: {
      name: "Bird's Opening",
      eco: 'A02-A03',
      description: '1.f4 asserting control over e5',
      lines: [
        { id: 'bird-from', name: "From's Gambit", moves: ['f2f4', 'e7e5'] },
        { id: 'bird-dutch', name: 'Dutch Reversed', moves: ['f2f4', 'd7d5'] }
      ]
    },
    catalan: {
      name: 'Catalan Opening',
      eco: 'E00-E09',
      description: 'Queen\'s Gambit and Réti ideas merged',
      lines: [
        { id: 'cat-open', name: 'Open Catalan', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'd7d5', 'f1g2', 'd5c4'] },
        { id: 'cat-closed', name: 'Closed Catalan', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'd7d5', 'f1g2', 'c7c6'] },
        { id: 'cat-nimzo', name: 'Catalan vs Nimzo', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'f8b4'] }
      ]
    },
    nimzoLarsen: {
      name: 'Nimzo-Larsen Attack',
      eco: 'A01',
      description: 'Fianchetto of the queenside bishop',
      lines: [
        { id: 'nl-classical', name: 'Classical', moves: ['b2b3', 'd7d5', 'c1b2'] },
        { id: 'nl-indian', name: 'Indian setup', moves: ['b2b3', 'g8f6', 'c1b2', 'g7g6'] }
      ]
    },
    vienna: {
      name: 'Vienna Game',
      eco: 'C25-C29',
      description: 'Quiet development leading to sharp play',
      lines: [
        { id: 'vie-gambit', name: 'Vienna Gambit', moves: ['e2e4', 'e7e5', 'b1c3', 'g8f6', 'f2f4'] },
        { id: 'vie-bishop', name: "Bishop's Opening Vienna", moves: ['e2e4', 'e7e5', 'b1c3', 'g8f6', 'f1c4'] },
        { id: 'vie-frankenstein', name: 'Frankenstein-Dracula', moves: ['e2e4', 'e7e5', 'b1c3', 'g8f6', 'f1c4', 'f6e4', 'd1h5', 'e4d6', 'c4b3'] }
      ]
    }
  },
    black: {
    sicilian: {
      name: 'Sicilian Defence',
      eco: 'B20-B99',
      description: 'Fighting defense against 1.e4',
      lines: [
        { id: 'sic-najdorf', name: 'Najdorf Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'] },
        { id: 'sic-dragon', name: 'Dragon Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'g7g6'] },
        { id: 'sic-scheveningen', name: 'Scheveningen Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e6'] },
        { id: 'sic-classical', name: 'Classical Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'd7d6'] },
        { id: 'sic-kan', name: 'Kan (Paulsen) Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'e7e6', 'd2d4', 'c5d4', 'f3d4', 'a7a6'] },
        { id: 'sic-taimanov', name: 'Taimanov Variation', moves: ['e2e4', 'c7c5', 'g1f3', 'e7e6', 'd2d4', 'c5d4', 'f3d4', 'b8c6'] },
        { id: 'sic-accelerated', name: 'Accelerated Dragon', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g7g6'] },
        { id: 'sic-sveshnikov', name: 'Sveshnikov (Pelikan)', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e5'] },
        { id: 'sic-grand-prix', name: 'Grand Prix Attack (vs)', moves: ['e2e4', 'c7c5', 'b1c3', 'b8c6', 'f2f4'] },
        { id: 'sic-alapin', name: 'Alapin Variation (vs 2.c3)', moves: ['e2e4', 'c7c5', 'c2c3'] },
        { id: 'sic-smith-morra', name: 'Smith-Morra Gambit (vs)', moves: ['e2e4', 'c7c5', 'd2d4', 'c5d4', 'c2c3'] },
        { id: 'sic-closed', name: 'Closed Sicilian (vs 2.Nc3 g3)', moves: ['e2e4', 'c7c5', 'b1c3', 'b8c6', 'g2g3'] }
      ]
    },
    french: {
      name: 'French Defence',
      eco: 'C00-C19',
      description: 'Solid defense with counterattacking chances',
      lines: [
        { id: 'fre-winawer', name: 'Winawer Variation', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'f8b4'] },
        { id: 'fre-classical', name: 'Classical Variation', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'g8f6'] },
        { id: 'fre-tarrasch', name: 'Tarrasch Variation', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1d2'] },
        { id: 'fre-advance', name: 'Advance Variation', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5'] },
        { id: 'fre-exchange', name: 'Exchange Variation', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4d5', 'e6d5'] },
        { id: 'fre-kia', name: "King's Indian Attack vs French", moves: ['e2e4', 'e7e6', 'd2d3', 'd7d5', 'b1d2'] }
      ]
    },
    caroKann: {
      name: 'Caro-Kann Defence',
      eco: 'B10-B19',
      description: 'Solid and reliable defense',
      lines: [
        { id: 'caro-classical', name: 'Classical Variation', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4'] },
        { id: 'caro-advance', name: 'Advance Variation', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5'] },
        { id: 'caro-exchange', name: 'Exchange Variation', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4d5', 'c6d5'] },
        { id: 'caro-panov', name: 'Panov Attack', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4d5', 'c6d5', 'c2c4'] },
        { id: 'caro-fantasy', name: 'Fantasy Variation', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'f2f3'] },
        { id: 'caro-two-knights', name: 'Two Knights Variation', moves: ['e2e4', 'c7c6', 'g1f3', 'd7d5', 'b1c3'] }
      ]
    },
    kingsIndian: {
      name: "King's Indian Defence (KID)",
      eco: 'E60-E99',
      description: 'Hypermodern defense with kingside attack potential',
      lines: [
        { id: 'kid-classical', name: 'Classical Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2'] },
        { id: 'kid-samisch', name: 'Sämisch Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f2f3'] },
        { id: 'kid-averbakh', name: 'Averbakh Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f1e2', 'e8g8', 'c1g5'] },
        { id: 'kid-four-pawns', name: 'Four Pawns Attack', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f2f4'] },
        { id: 'kid-petrosian', name: 'Petrosian System', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2', 'e7e5', 'd4d5'] },
        { id: 'kid-mardelplata', name: 'Mar del Plata', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2', 'e7e5', 'e1g1', 'b8c6'] }
      ]
    },
    nimzoIndian: {
      name: 'Nimzo-Indian Defence',
      eco: 'E20-E59',
      description: 'Flexible defense controlling e4',
      lines: [
        { id: 'nimzo-classical', name: 'Classical (4.Qc2)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'd1c2'] },
        { id: 'nimzo-rubinstein', name: 'Rubinstein (4.e3)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'e2e3'] },
        { id: 'nimzo-samisch', name: 'Sämisch (4.a3)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'a2a3'] },
        { id: 'nimzo-leningrad', name: 'Leningrad (4.Bg5)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'c1g5'] },
        { id: 'nimzo-hubner', name: 'Hübner Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'e2e3', 'c7c5', 'f1d3', 'b8c6', 'g1f3', 'b4c3', 'b2c3', 'd7d6'] }
      ]
    },
    queensIndian: {
      name: "Queen's Indian Defence",
      eco: 'E12-E19',
      description: 'Solid hypermodern defense controlling center',
      lines: [
        { id: 'qid-classical', name: 'Classical (4.e3)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'b7b6', 'e2e3'] },
        { id: 'qid-petrosian', name: 'Petrosian System (4.a3)', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'b7b6', 'a2a3'] },
        { id: 'qid-g3', name: '4.g3 Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'b7b6', 'g2g3'] }
      ]
    },
    grunfeld: {
      name: 'Grünfeld Defence',
      eco: 'D70-D99',
      description: 'Active and dynamic hypermodern opening',
      lines: [
        { id: 'gru-exchange', name: 'Exchange Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'd7d5', 'c4d5', 'f6d5', 'e2e4', 'd5c3', 'b2c3'] },
        { id: 'gru-russian', name: 'Russian System', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'd7d5', 'g1f3', 'f8g7', 'd1b3'] },
        { id: 'gru-neo', name: 'Neo-Grünfeld', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'g2g3', 'd7d5'] },
        { id: 'gru-taimanov', name: 'Taimanov (4.Nf3)', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'd7d5', 'g1f3'] }
      ]
    },
    slav: {
      name: 'Slav Defence',
      eco: 'D10-D19',
      description: 'Solid defense to the Queen\'s Gambit',
      lines: [
        { id: 'slav-main', name: 'Main Line Slav', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'd5c4'] },
        { id: 'slav-semi', name: 'Semi-Slav', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6'] },
        { id: 'slav-meran', name: 'Meran Variation', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6', 'e2e3', 'b8d7', 'f1d3', 'd5c4', 'd3c4', 'b7b5'] },
        { id: 'slav-moscow', name: 'Moscow Variation', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6', 'c1g5', 'h7h6', 'g5f6', 'd8f6'] },
        { id: 'slav-anti-moscow', name: 'Anti-Moscow Gambit', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6', 'c1g5', 'h7h6', 'g5h4', 'g7g5'] }
      ]
    },
    dutch: {
      name: 'Dutch Defence',
      eco: 'A80-A99',
      description: 'Aggressive fight for e4',
      lines: [
        { id: 'dut-stonewall', name: 'Stonewall Dutch', moves: ['d2d4', 'f7f5', 'g2g3', 'g8f6', 'f1g2', 'e7e6', 'c2c4', 'd7d5'] },
        { id: 'dut-leningrad', name: 'Leningrad Dutch', moves: ['d2d4', 'f7f5', 'g2g3', 'g8f6', 'f1g2', 'g7g6'] },
        { id: 'dut-classical', name: 'Classical Dutch', moves: ['d2d4', 'f7f5', 'g2g3', 'g8f6', 'f1g2', 'e7e6', 'c2c4', 'f8e7', 'g1f3', 'e8g8', 'e1g1', 'd7d6'] }
      ]
    },
    pirc: {
      name: 'Pirc Defence',
      eco: 'B07-B09',
      description: 'Hypermodern dark-square strategy',
      lines: [
        { id: 'pirc-austrian', name: 'Austrian Attack', moves: ['e2e4', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'g7g6', 'f2f4'] },
        { id: 'pirc-classical', name: 'Classical Variation', moves: ['e2e4', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'g7g6', 'g1f3'] },
        { id: 'pirc-150', name: '150 Attack', moves: ['e2e4', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'g7g6', 'c1e3', 'c7c6', 'd1d2'] }
      ]
    },
    modern: {
      name: 'Modern Defence',
      eco: 'B06',
      description: 'Flexible fianchetto defense',
      lines: [
        { id: 'mod-main', name: 'Classical Main Line', moves: ['e2e4', 'g7g6', 'd2d4', 'f8g7', 'g1f3', 'd7d6', 'f1c4'] },
        { id: 'mod-averbakh', name: 'Averbakh System vs Modern', moves: ['e2e4', 'g7g6', 'd2d4', 'f8g7', 'c2c4'] },
        { id: 'mod-hippo', name: 'Hippo Formation', moves: ['e2e4', 'g7g6', 'd2d4', 'f8g7', 'b1c3', 'd7d6', 'g1f3', 'e7e6', 'f1c4', 'g8e7', 'e1g1', 'h7h6'] }
      ]
    },
    benoni: {
      name: 'Benoni Defence',
      eco: 'A56-A79',
      description: 'Dynamic imbalance from move 1',
      lines: [
        { id: 'ben-modern', name: 'Modern Benoni', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'e7e6', 'b1c3', 'e6d5', 'c4d5', 'd7d6'] },
        { id: 'ben-czech', name: 'Czech Benoni', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'e7e5'] },
        { id: 'ben-benko', name: 'Benko Gambit', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'b7b5'] },
        { id: 'ben-snake', name: 'Snake Benoni', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'e7e6', 'b1c3', 'e6d5', 'c4d5', 'f8d6'] }
      ]
    },
    alekhine: {
      name: "Alekhine's Defence",
      eco: 'B02-B05',
      description: 'Provoking white center pawns',
      lines: [
        { id: 'alek-four-pawns', name: 'Four Pawns Attack', moves: ['e2e4', 'g8f6', 'e4e5', 'f6d5', 'c2c4', 'd5b6', 'd2d4', 'd7d6', 'f2f4'] },
        { id: 'alek-exchange', name: 'Exchange Variation', moves: ['e2e4', 'g8f6', 'e4e5', 'f6d5', 'c2c4', 'd5b6', 'd2d4', 'd7d6', 'e5d6'] },
        { id: 'alek-modern', name: 'Modern Variation', moves: ['e2e4', 'g8f6', 'e4e5', 'f6d5', 'd2d4', 'd7d6', 'g1f3'] }
      ]
    },
    budapest: {
      name: 'Budapest Gambit',
      eco: 'A51-A52',
      description: 'Early gambit against 1.d4 c4',
      lines: [
        { id: 'bud-fajarowicz', name: 'Fajarowicz Gambit', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e5', 'd4e5', 'f6e4'] },
        { id: 'bud-rubinstein', name: 'Rubinstein Variation', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e5', 'd4e5', 'f6g4', 'c1f4'] },
        { id: 'bud-declined', name: 'Declined', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e5', 'd4d5'] }
      ]
    },
    scandinavian: {
      name: 'Scandinavian Defence',
      eco: 'B01',
      description: 'Direct challenge to 1.e4',
      lines: [
        { id: 'scan-main', name: 'Main Line (Qxd5)', moves: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5'] },
        { id: 'scan-modern', name: 'Modern Variation (Nf6)', moves: ['e2e4', 'd7d5', 'e4d5', 'g8f6'] },
        { id: 'scan-icelandic', name: 'Icelandic Gambit', moves: ['e2e4', 'd7d5', 'e4d5', 'g8f6', 'c2c4', 'e7e6'] },
        { id: 'scan-portuguese', name: 'Portuguese Variation', moves: ['e2e4', 'd7d5', 'e4d5', 'g8f6', 'd2d4', 'c8g4'] }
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

/**
 * Turns pasted PGN (one or more games, e.g. from a ChessBase or Lichess study) into repertoire lines
 * with moves in the same "e2e4" format as the built-in repertoire. Side variations are ignored.
 * Returns { lines, errors }.
 */
export function parsePGNToLines(pgn, color = 'white') {
  const lines = []
  const errors = []
  const games = pgn
    .split(/(?=\[Event )/)
    .map((g) => g.trim())
    .filter(Boolean)

  games.forEach((text, index) => {
    const chess = new Chess()
    try {
      // Drop comments and variations, which chess.js does not need for a main line.
      chess.loadPgn(stripVariations(text.replace(/\{[^}]*\}/g, '')))
    } catch (e) {
      errors.push(`Game ${index + 1}: ${e.message}`)
      return
    }
    const moves = chess.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion || ''))
    if (moves.length === 0) {
      errors.push(`Game ${index + 1}: no moves found`)
      return
    }
    const headers = chess.getHeaders()
    const title = headers.Opening || headers.Event || headers.White
    lines.push({
      id: `imported-${Date.now().toString(36)}-${index}`,
      name: title && title !== '?' ? title : `Imported line ${index + 1}`,
      moves,
      color,
      notes: 'Imported from PGN',
    })
  })
  return { lines, errors }
}

function stripVariations(text) {
  let depth = 0
  let out = ''
  for (const ch of text) {
    if (ch === '(') depth++
    else if (ch === ')') depth = Math.max(0, depth - 1)
    else if (depth === 0) out += ch
  }
  return out
}
