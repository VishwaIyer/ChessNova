import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/common/States'

/** Credits and licences for the open-source parts ChessNova is built on. */
export default function About() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="About ChessNova" description="Online training for the academy's Road to FIDE Rated and Road to Titled programmes." />
      <Card>
        <CardHeader><CardTitle className="text-lg">Fair play</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Tournament games are played live on ChessNova. During a game the computer analysis tools are switched off, and
            leaving the game tab is recorded. Arbiters review games with engine analysis after they finish.</p>
          <p>Using an engine, another person's help or opening books during a rated game can lead to removal from tournaments.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-lg">Open-source software</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            <strong>Stockfish</strong> (chess engine, running in your browser) — © the Stockfish developers, licensed under the{' '}
            <a className="text-primary hover:underline" href="/engine/STOCKFISH-LICENSE.txt" target="_blank" rel="noopener noreferrer">GNU GPL v3</a>.
            Source code: <a className="text-primary hover:underline" href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener noreferrer">official-stockfish/Stockfish</a>{' '}
            and the web build <a className="text-primary hover:underline" href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener noreferrer">nmrugg/stockfish.js</a> (v18).
          </p>
          <p><strong>chess.js</strong> (BSD-2-Clause), <strong>react-chessboard</strong> (MIT), React, Tailwind CSS and Radix UI (MIT).</p>
          <p>Puzzles imported from the <a className="text-primary hover:underline" href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener noreferrer">Lichess puzzle database</a> (CC0).</p>
        </CardContent>
      </Card>
    </div>
  )
}
