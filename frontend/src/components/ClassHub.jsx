import { useMemo, useState } from 'react'
import { Calendar, momentLocalizer } from 'react-big-calendar'
import moment from 'moment'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { CalendarDays, Clock, ExternalLink, MessagesSquare, PlayCircle, Video } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ErrorState, Loading, PageHeader } from '@/components/common/States'
import BatchChat from '@/components/chat/BatchChat'
import { useApi } from '@/hooks/useApi'
import { getClasses, getRecordings } from '@/lib/classes'
import { useAuthStore } from '@/store/authStore'

const localizer = momentLocalizer(moment)
const when = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/** The student's batch: upcoming classes (with join links), recordings and the batch chat. */
export default function ClassHub() {
  const user = useAuthStore((s) => s.user)
  const classes = useApi(getClasses)
  const recordings = useApi(getRecordings)
  const [view, setView] = useState('list')
  const [now] = useState(() => Date.now())
  const upcoming = useMemo(
    () => (classes.data || []).filter((c) => new Date(c.startsAt).getTime() + c.durationMinutes * 60000 > now),
    [classes.data, now]
  )
  const events = useMemo(
    () => (classes.data || []).map((c) => ({
      title: c.title,
      start: new Date(c.startsAt),
      end: new Date(new Date(c.startsAt).getTime() + c.durationMinutes * 60000),
      resource: c,
    })),
    [classes.data]
  )

  const next = upcoming[0]
  const live = next && new Date(next.startsAt).getTime() - 10 * 60000 <= now

  return (
    <div className="space-y-6">
      <PageHeader title="Classes" description={user?.student?.batchName} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className={live ? 'border-primary' : ''}>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Video className="w-5 h-5" /> {live ? 'Class is starting' : 'Next class'}</CardTitle></CardHeader>
            <CardContent>
              {classes.loading ? <Loading /> : classes.error ? <ErrorState message={classes.error} onRetry={classes.reload} />
                : next ? (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xl font-semibold">{next.title}</p>
                      <p className="text-muted-foreground flex items-center gap-2"><Clock className="w-4 h-4" /> {when(next.startsAt)} · {next.durationMinutes} min</p>
                      {next.description && <p className="text-sm mt-2 whitespace-pre-wrap">{next.description}</p>}
                    </div>
                    <a href={next.meetingLink} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded bg-primary text-primary-foreground px-4 py-2 font-semibold">
                      Join class <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ) : <p className="text-muted-foreground">No upcoming classes scheduled.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2"><CalendarDays className="w-5 h-5" /> Schedule</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant={view === 'list' ? 'default' : 'outline'} onClick={() => setView('list')}>List</Button>
                <Button size="sm" variant={view === 'calendar' ? 'default' : 'outline'} onClick={() => setView('calendar')}>Calendar</Button>
              </div>
            </CardHeader>
            <CardContent>
              {view === 'list' ? (
                upcoming.length === 0 ? <p className="text-muted-foreground">Nothing scheduled.</p> : (
                  <ul className="divide-y divide-border">
                    {upcoming.map((c) => (
                      <li key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div><p className="font-medium">{c.title}</p><p className="text-sm text-muted-foreground">{when(c.startsAt)}</p></div>
                        <a href={c.meetingLink} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">Meeting link</a>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div className="h-[520px] rbc-dark">
                  <Calendar localizer={localizer} events={events} views={['month', 'week', 'agenda']} defaultView="month"
                    onSelectEvent={(e) => window.open(e.resource.meetingLink, '_blank', 'noopener')} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><PlayCircle className="w-5 h-5" /> Recordings</CardTitle></CardHeader>
            <CardContent>
              {recordings.loading ? <Loading /> : recordings.error ? <ErrorState message={recordings.error} onRetry={recordings.reload} />
                : recordings.data.length === 0 ? <p className="text-muted-foreground">Recordings of past classes will appear here.</p> : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {recordings.data.map((r) => (
                      <li key={r.id}>
                        <a href={r.videoUrl} target="_blank" rel="noopener noreferrer" className="block rounded border border-border p-3 hover:border-primary">
                          <p className="font-medium">{r.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {r.recordedAt ? new Date(r.recordedAt).toLocaleDateString() : ''}{r.durationMinutes ? ` · ${r.durationMinutes} min` : ''}
                          </p>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader><CardTitle className="text-lg flex items-center gap-2"><MessagesSquare className="w-5 h-5" /> Batch chat</CardTitle></CardHeader>
          <CardContent><BatchChat height="h-[520px]" /></CardContent>
        </Card>
      </div>
    </div>
  )
}
