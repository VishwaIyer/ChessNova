import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Flag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ErrorState, Loading, PageHeader } from '@/components/common/States'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'

const RESULT = { WHITE_WIN: '1–0', BLACK_WIN: '0–1', DRAW: '½–½' }
const minutes = (ms) => (ms >= 60000 ? `${Math.round(ms / 60000)} min` : `${Math.round(ms / 1000)} s`)

/**
 * Every live game with its fair-play signals: how often and how long each player left the game tab, and
 * whether an admin has reviewed it. Open a game to run the engine comparison.
 */
export default function AdminGames() {
  const [status, setStatus] = useState('FINISHED')
  const { data, error, loading, reload } = useApi(() => admin.listGames(status, 100), [status])

  return (
    <div className="space-y-6">
      <PageHeader title="Games & fair play" description="Signals are not proof: they show which games deserve a closer look." />
      <div className="flex gap-2">
        {[['ACTIVE', 'Live now'], ['FINISHED', 'Finished']].map(([value, label]) => (
          <Button key={value} size="sm" variant={status === value ? 'default' : 'outline'} onClick={() => setStatus(value)}>{label}</Button>
        ))}
      </div>
      <Card>
        <CardContent className="pt-6">
          {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Game</TableHead><TableHead>Event</TableHead><TableHead>Result</TableHead>
                  <TableHead>Left the tab (W / B)</TableHead><TableHead>Review</TableHead><TableHead />
                </TableRow></TableHeader>
                <TableBody>
                  {data.map((row) => {
                    const g = row.game
                    const suspicious = row.whiteAwayMs > 60000 || row.blackAwayMs > 60000 || row.whiteFocusLost > 5 || row.blackFocusLost > 5
                    return (
                      <TableRow key={g.id}>
                        <TableCell className="font-medium">{g.white.name} – {g.black.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{g.tournamentName}{g.round ? ` · R${g.round}` : ''}</TableCell>
                        <TableCell>{g.result ? RESULT[g.result] : <Badge>Live</Badge>}</TableCell>
                        <TableCell className="text-sm">
                          {row.whiteFocusLost}× ({minutes(row.whiteAwayMs)}) / {row.blackFocusLost}× ({minutes(row.blackAwayMs)})
                          {suspicious && <AlertTriangle className="w-4 h-4 inline ml-2 text-yellow-400" aria-label="Worth a look" />}
                        </TableCell>
                        <TableCell>
                          {row.flagged ? <Badge variant="destructive"><Flag className="w-3 h-3 mr-1" /> Flagged</Badge>
                            : row.reviewed ? <Badge variant="outline">Reviewed</Badge> : <span className="text-sm text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-right"><Link className="text-primary hover:underline text-sm" to={`/admin/games/${g.id}`}>Open</Link></TableCell>
                      </TableRow>
                    )
                  })}
                  {data.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No games.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
