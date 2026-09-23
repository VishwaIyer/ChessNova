import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field, Select } from '@/components/common/Form'
import { StatusBadge } from '@/components/tournament/TournamentViews'
import { emptyTournament, formatLabel, timeControl } from '@/lib/tournamentFormat'
import { fromLocalInput } from '@/lib/dates'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'
import { getTournaments } from '@/lib/tournaments'
import { errorMessage } from '@/lib/api'

/** Create tournaments (open to both batches) and run them round by round. */
export default function AdminTournaments() {
  const list = useApi(getTournaments)
  const [creating, setCreating] = useState(false)
  return (
    <div className="space-y-6">
      <PageHeader title="Tournaments" description="All tournaments are visible to both batches. Games are played live on ChessNova."
        actions={!creating && <Button onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-2" /> New tournament</Button>} />
      {creating && <TournamentForm initial={emptyTournament()} onCancel={() => setCreating(false)} onSaved={() => { setCreating(false); list.reload() }} />}
      {list.loading && !list.data ? <Loading /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.data.map((t) => (
            <Link key={t.id} to={`/admin/tournaments/${t.id}`}>
              <Card className="hover:border-primary h-full">
                <CardContent className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{t.name}</p><StatusBadge status={t.status} /></div>
                  <p className="text-sm text-muted-foreground">{formatLabel(t.format)} · {timeControl(t)} · {t.playerCount} players · {new Date(t.startsAt).toLocaleString()}</p>
                  {t.status === 'ONGOING' && <p className="text-sm">Round {t.currentRound} of {t.totalRounds}</p>}
                </CardContent>
              </Card>
            </Link>
          ))}
          {list.data.length === 0 && <p className="text-muted-foreground">No tournaments yet.</p>}
        </div>
      )}
    </div>
  )
}

export function TournamentForm({ initial, id, onCancel, onSaved }) {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? (v.target.type === 'checkbox' ? v.target.checked : v.target.value) : v }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const body = {
      name: form.name,
      description: form.description || null,
      format: form.format,
      totalRounds: Number(form.totalRounds),
      baseTimeSeconds: Math.round(Number(form.baseMinutes) * 60),
      incrementSeconds: Number(form.incrementSeconds),
      startsAt: fromLocalInput(form.startsAt),
      rated: form.rated,
    }
    try {
      await (id ? admin.updateTournament(id, body) : admin.createTournament(body))
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">{id ? 'Edit tournament' : 'New tournament'}</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2"><Field label="Name" htmlFor="t-name"><Input id="t-name" required value={form.name} onChange={set('name')} /></Field></div>
          <Field label="Starts at" htmlFor="t-start"><Input id="t-start" type="datetime-local" required value={form.startsAt} onChange={set('startsAt')} /></Field>
          <Field label="Format" htmlFor="t-format">
            <Select id="t-format" value={form.format} onChange={set('format')} options={[{ value: 'SWISS', label: 'Swiss' }, { value: 'ROUND_ROBIN', label: 'Round robin (everyone plays everyone)' }]} />
          </Field>
          <Field label="Rounds" htmlFor="t-rounds" hint={form.format === 'ROUND_ROBIN' ? 'Set automatically from the number of players' : undefined}>
            <Input id="t-rounds" type="number" min={1} max={15} disabled={form.format === 'ROUND_ROBIN'} value={form.totalRounds} onChange={set('totalRounds')} />
          </Field>
          <Field label="Rated" htmlFor="t-rated">
            <label className="flex items-center gap-2 h-10"><input id="t-rated" type="checkbox" checked={form.rated} onChange={set('rated')} /> Changes club ratings</label>
          </Field>
          <Field label="Minutes per player" htmlFor="t-base"><Input id="t-base" type="number" min={1} max={180} step="0.5" required value={form.baseMinutes} onChange={set('baseMinutes')} /></Field>
          <Field label="Increment (seconds per move)" htmlFor="t-inc"><Input id="t-inc" type="number" min={0} max={180} required value={form.incrementSeconds} onChange={set('incrementSeconds')} /></Field>
          <div className="md:col-span-3"><Field label="Description (optional)" htmlFor="t-desc"><Textarea id="t-desc" value={form.description || ''} onChange={set('description')} /></Field></div>
          <div className="md:col-span-3 flex items-center gap-2">
            <Button type="submit" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : id ? 'Save' : 'Create'}</Button>
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Notice kind="error">{error}</Notice>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
