import { Link } from 'react-router-dom'
import { BookOpen, Brain, CheckCircle2, ClipboardList, Crown, Circle, Puzzle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Empty, ErrorState, Loading, PageHeader } from '@/components/common/States'
import { useApi } from '@/hooks/useApi'
import { getMyAssignments } from '@/lib/dashboard'

const TYPES = {
  PUZZLE: { icon: Puzzle, label: 'Puzzle', link: (i) => `/puzzles?puzzle=${i.ref}&item=${i.id}` },
  OPENING_LINE: { icon: BookOpen, label: 'Opening line', link: (i) => `/openings?line=${i.ref}&item=${i.id}` },
  MIDDLEGAME_POSITION: { icon: Brain, label: 'Middlegame', link: (i) => `/middlegame?position=${i.ref}&item=${i.id}` },
  ENDGAME_POSITION: { icon: Crown, label: 'Endgame', link: (i) => `/endgame?position=${i.ref}&item=${i.id}` },
}

/** Work set by the academy for the student's batch or for them personally. Each item opens its trainer. */
export default function Assignments() {
  const { data, error, loading, reload } = useApi(getMyAssignments)
  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader title="Assignments" description="Set by your coaches. Items are ticked off automatically when you finish them." />
      {data.length === 0 ? (
        <Empty icon={ClipboardList} title="No assignments yet">Your coaches will add work here.</Empty>
      ) : (
        data.map((a) => (
          <Card key={a.id} className={a.overdue ? 'border-red-500/60' : ''}>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-lg">{a.title}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {a.studentId ? 'Just for you' : a.batchName}
                  {a.dueAt && ` · due ${new Date(a.dueAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
                </p>
              </div>
              {a.completedCount === a.totalCount ? <Badge className="bg-green-600">Done</Badge>
                : a.overdue ? <Badge variant="destructive">Overdue</Badge>
                : <Badge variant="outline">{a.completedCount}/{a.totalCount}</Badge>}
            </CardHeader>
            <CardContent className="space-y-3">
              {a.description && <p className="text-sm whitespace-pre-wrap">{a.description}</p>}
              <Progress value={(100 * a.completedCount) / Math.max(1, a.totalCount)} className="h-2" />
              <ul className="divide-y divide-border">
                {a.items.map((item) => {
                  const type = TYPES[item.type]
                  const Icon = type?.icon || Circle
                  return (
                    <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm">
                        {item.completed ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Icon className="w-4 h-4 text-muted-foreground" />}
                        <span className={item.completed ? 'text-muted-foreground line-through' : ''}>{item.title}</span>
                        <span className="text-xs text-muted-foreground">({type?.label})</span>
                      </span>
                      {type && (
                        <Link to={type.link(item)} className="text-sm text-primary hover:underline shrink-0">
                          {item.completed ? 'Practise again' : 'Start'}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
