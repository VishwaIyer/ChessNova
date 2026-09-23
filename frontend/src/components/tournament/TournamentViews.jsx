import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { batchShort, statusLabel } from '@/lib/tournamentFormat'


export function StatusBadge({ status }) {
  const variant = status === 'ONGOING' ? 'default' : status === 'UPCOMING' ? 'secondary' : 'outline'
  return <Badge variant={variant}>{statusLabel[status] ?? status}</Badge>
}

const RESULT_TEXT = { WHITE_WIN: '1–0', BLACK_WIN: '0–1', DRAW: '½–½', BYE: 'bye' }

export function StandingsTable({ standings, highlight }) {
  if (!standings?.length) return <p className="text-sm text-muted-foreground">No players yet.</p>
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">#</TableHead>
            <TableHead>Player</TableHead>
            <TableHead className="text-right">Rating</TableHead>
            <TableHead className="text-right">Points</TableHead>
            <TableHead className="text-right hidden sm:table-cell" title="Sum of opponents' points (tie-break)">Buchholz</TableHead>
            <TableHead className="text-right hidden sm:table-cell">W / D / L</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {standings.map((s) => (
            <TableRow key={s.studentId} className={s.studentId === highlight ? 'bg-primary/10' : ''}>
              <TableCell>{s.rank}</TableCell>
              <TableCell>
                {s.name}
                <span className="ml-2 text-xs text-muted-foreground">{batchShort[s.batch]}</span>
              </TableCell>
              <TableCell className="text-right">{s.rating}</TableCell>
              <TableCell className="text-right font-semibold">{s.points}</TableCell>
              <TableCell className="text-right hidden sm:table-cell">{s.buchholz}</TableCell>
              <TableCell className="text-right hidden sm:table-cell">{s.wins} / {s.draws} / {s.losses}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * Pairings grouped by round, newest round first. `gameLink(pairing)` returns a link for boards the viewer
 * may open (their own game for students, any game for admins); `renderActions` adds admin controls.
 */
export function PairingsByRound({ pairings, gameLink, renderActions, highlight }) {
  if (!pairings?.length) return <p className="text-sm text-muted-foreground">Pairings appear when the tournament starts.</p>
  const rounds = [...new Set(pairings.map((p) => p.round))].sort((a, b) => b - a)
  return (
    <div className="space-y-5">
      {rounds.map((round) => (
        <div key={round}>
          <p className="font-semibold mb-2">Round {round}</p>
          <ul className="space-y-2">
            {pairings.filter((p) => p.round === round).map((p) => {
              const mine = highlight && (p.white?.studentId === highlight || p.black?.studentId === highlight)
              const link = gameLink?.(p)
              return (
                <li key={p.id} className={`rounded border p-2 flex flex-wrap items-center justify-between gap-2 ${mine ? 'border-primary' : 'border-border'}`}>
                  <span className="text-sm">
                    <span className="text-muted-foreground mr-2">Board {p.board}</span>
                    {p.black ? <>{p.white.name} <span className="text-muted-foreground">vs</span> {p.black.name}</> : <>{p.white.name} <span className="text-muted-foreground">has a bye</span></>}
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    {p.result ? <strong>{RESULT_TEXT[p.result]}</strong>
                      : p.gameStatus === 'ACTIVE' ? <Badge>Live</Badge> : null}
                    {link && <Link to={link} className="text-primary hover:underline">{p.gameStatus === 'ACTIVE' && mine ? 'Play' : 'Open'}</Link>}
                    {renderActions?.(p)}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
