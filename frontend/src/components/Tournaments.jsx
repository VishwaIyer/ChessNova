import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Clock, Trophy, Users } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Empty, ErrorState, Loading, PageHeader } from '@/components/common/States'
import { StatusBadge } from '@/components/tournament/TournamentViews'
import { formatLabel, timeControl } from '@/lib/tournamentFormat'
import { useApi } from '@/hooks/useApi'
import { getTournaments } from '@/lib/tournaments'

const FILTERS = [['UPCOMING', 'Upcoming'], ['ONGOING', 'In progress'], ['COMPLETED', 'Finished']]

/** Every tournament the academy runs, open to students of both batches. */
export default function Tournaments() {
  const { data, error, loading, reload } = useApi(getTournaments)
  const [filter, setFilter] = useState('UPCOMING')
  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const shown = data.filter((t) => t.status === filter)
  return (
    <div className="space-y-6">
      <PageHeader title="Tournaments" description="Open to both batches. Games are played live here on ChessNova." />
      <div className="flex gap-2">
        {FILTERS.map(([value, label]) => (
          <Button key={value} size="sm" variant={filter === value ? 'default' : 'outline'} onClick={() => setFilter(value)}>
            {label} ({data.filter((t) => t.status === value).length})
          </Button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Empty icon={Trophy} title="Nothing here yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((t) => (
            <Link key={t.id} to={`/tournaments/${t.id}`}>
              <Card className="h-full hover:border-primary transition-colors">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{t.name}</h2>
                    <StatusBadge status={t.status} />
                  </div>
                  {t.description && <p className="text-sm text-muted-foreground line-clamp-2">{t.description}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{new Date(t.startsAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{timeControl(t)} · {formatLabel(t.format)}</span>
                    <span className="flex items-center gap-1"><Users className="w-4 h-4" />{t.playerCount} players</span>
                  </div>
                  {t.registered && <p className="text-sm text-green-400">You are registered</p>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
