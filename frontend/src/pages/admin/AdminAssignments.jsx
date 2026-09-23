import { useMemo, useState } from 'react'
import { BarChart3, Loader2, Plus, Search, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field, Select } from '@/components/common/Form'
import { fromLocalInput } from '@/lib/dates'
import { useApi } from '@/hooks/useApi'
import { admin, batchLabel, BATCHES } from '@/lib/admin'
import { errorMessage } from '@/lib/api'
import { getLinesForColor } from '@/lib/chess/openingRepertoire'
import { MIDDLEGAME_THEMES } from '@/lib/chess/middlegameData'
import { ENDGAME_CATEGORIES } from '@/lib/chess/endgameData'

const TYPE_LABEL = { PUZZLE: 'Puzzle', OPENING_LINE: 'Opening line', MIDDLEGAME_POSITION: 'Middlegame', ENDGAME_POSITION: 'Endgame' }

/** Set work for a whole batch or one student, and follow who has finished it. */
export default function AdminAssignments() {
  const list = useApi(admin.listAssignments)
  const [creating, setCreating] = useState(false)
  const [progressFor, setProgressFor] = useState(null)

  return (
    <div className="space-y-6">
      <PageHeader title="Assignments" description="Students see these on their dashboard and Assignments page."
        actions={!creating && <Button onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-2" /> New assignment</Button>} />
      {creating && <AssignmentBuilder onCancel={() => setCreating(false)} onCreated={() => { setCreating(false); list.reload() }} />}
      {list.loading && !list.data ? <Loading /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <div className="space-y-3">
          {list.data.length === 0 && <p className="text-muted-foreground">No assignments yet.</p>}
          {list.data.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.studentName ? `For ${a.studentName}` : batchLabel(a.batch)} · {a.totalCount} item(s)
                    {a.dueAt && ` · due ${new Date(a.dueAt).toLocaleString()}`}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {a.items.map((i) => <Badge key={i.id} variant="secondary" className="text-xs">{TYPE_LABEL[i.type]}: {i.title}</Badge>)}
                  </div>
                </div>
                <span className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setProgressFor(a)}><BarChart3 className="w-4 h-4 mr-1" /> Progress</Button>
                  <Button size="sm" variant="ghost" aria-label="Delete assignment"
                    onClick={async () => { if (window.confirm(`Delete "${a.title}" and its progress?`)) { await admin.deleteAssignment(a.id); list.reload() } }}>
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </Button>
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {progressFor && <ProgressDialog assignment={progressFor} onClose={() => setProgressFor(null)} />}
    </div>
  )
}

function ProgressDialog({ assignment, onClose }) {
  const { data, error, loading } = useApi(() => admin.assignmentProgress(assignment.id), [assignment.id])
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{assignment.title}</DialogTitle></DialogHeader>
        {loading ? <Loading /> : error ? <p className="text-red-400">{error}</p> : (
          <ul className="divide-y divide-border">
            {data.students.map((s) => (
              <li key={s.studentId} className="py-2 flex items-center justify-between">
                <span>{s.fullName}</span>
                <Badge variant={s.completed >= data.totalItems ? 'default' : 'outline'}>{s.completed}/{data.totalItems}</Badge>
              </li>
            ))}
            {data.students.length === 0 && <p className="text-sm text-muted-foreground">No students in this batch yet.</p>}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}

function AssignmentBuilder({ onCancel, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', target: 'batch', batch: BATCHES[0].value, studentId: '', dueAt: '' })
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const students = useApi(() => (form.target === 'student' ? admin.listStudents({}) : Promise.resolve([])), [form.target])
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const add = (item) => setItems((list) => (list.some((i) => i.type === item.type && i.ref === item.ref) ? list : [...list, item]))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await admin.createAssignment({
        title: form.title,
        description: form.description || null,
        batch: form.target === 'batch' ? form.batch : null,
        studentId: form.target === 'student' ? form.studentId : null,
        dueAt: fromLocalInput(form.dueAt),
        items: items.map(({ type, ref, title }) => ({ type, ref, title })),
      })
      onCreated()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">New assignment</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Title" htmlFor="as-title"><Input id="as-title" required value={form.title} onChange={set('title')} placeholder="Week 3: forks and pins" /></Field>
            <Field label="Due (optional)" htmlFor="as-due"><Input id="as-due" type="datetime-local" value={form.dueAt} onChange={set('dueAt')} /></Field>
            <Field label="For" htmlFor="as-target">
              <Select id="as-target" value={form.target} onChange={set('target')} options={[{ value: 'batch', label: 'A whole batch' }, { value: 'student', label: 'One student' }]} />
            </Field>
            {form.target === 'batch' ? (
              <Field label="Batch" htmlFor="as-batch"><Select id="as-batch" value={form.batch} onChange={set('batch')} options={BATCHES} /></Field>
            ) : (
              <Field label="Student" htmlFor="as-student">
                <Select id="as-student" value={form.studentId} onChange={set('studentId')} required
                  options={[{ value: '', label: students.loading ? 'Loading…' : 'Choose a student' },
                    ...(students.data || []).map((s) => ({ value: s.id, label: `${s.fullName} (${s.batchName})` }))]} />
              </Field>
            )}
          </div>
          <Field label="Instructions (optional)" htmlFor="as-desc"><Textarea id="as-desc" value={form.description} onChange={set('description')} /></Field>

          <div className="rounded-lg border border-border p-3 space-y-3">
            <p className="font-medium">Items ({items.length})</p>
            {items.map((i) => (
              <div key={`${i.type}:${i.ref}`} className="flex items-center justify-between text-sm bg-background rounded px-2 py-1">
                <span><Badge variant="outline" className="mr-2">{TYPE_LABEL[i.type]}</Badge>{i.title}</span>
                <button type="button" aria-label="Remove item" onClick={() => setItems((list) => list.filter((x) => x !== i))}><X className="w-4 h-4" /></button>
              </div>
            ))}
            <ItemPicker onAdd={add} />
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" disabled={busy || items.length === 0}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create assignment'}</Button>
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Notice kind="error">{error}</Notice>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/** Adds items from the puzzle bank or the built-in opening, middlegame and endgame material. */
function ItemPicker({ onAdd }) {
  const [type, setType] = useState('PUZZLE')
  const [query, setQuery] = useState({ minRating: 800, maxRating: 1600, theme: '' })
  const [puzzles, setPuzzles] = useState(null)

  const openingLines = useMemo(() => [
    ...getLinesForColor('white').map((l) => ({ ref: l.id, title: `${l.openingName}: ${l.name} (White)` })),
    ...getLinesForColor('black').map((l) => ({ ref: l.id, title: `${l.openingName}: ${l.name} (Black)` })),
  ], [])
  const middlegame = useMemo(() => Object.values(MIDDLEGAME_THEMES).flatMap((t) =>
    t.positions.map((p) => ({ ref: p.id, title: `${t.name}: ${p.theme}` }))), [])
  const endgame = useMemo(() => Object.values(ENDGAME_CATEGORIES).flatMap((c) =>
    c.positions.map((p) => ({ ref: p.id, title: `${c.name}: ${p.description}` }))), [])
  const lists = { OPENING_LINE: openingLines, MIDDLEGAME_POSITION: middlegame, ENDGAME_POSITION: endgame }

  async function searchPuzzles() {
    const page = await admin.searchPuzzles({ ...query, size: 30 })
    setPuzzles(page.content)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {Object.entries(TYPE_LABEL).map(([value, label]) => (
          <Button key={value} type="button" size="sm" variant={type === value ? 'default' : 'outline'} onClick={() => setType(value)}>{label}</Button>
        ))}
      </div>
      {type === 'PUZZLE' ? (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2 items-end">
            <Input type="number" className="w-24" aria-label="Min rating" value={query.minRating} onChange={(e) => setQuery({ ...query, minRating: e.target.value })} />
            <Input type="number" className="w-24" aria-label="Max rating" value={query.maxRating} onChange={(e) => setQuery({ ...query, maxRating: e.target.value })} />
            <Input className="w-36" aria-label="Theme" placeholder="theme e.g. fork" value={query.theme} onChange={(e) => setQuery({ ...query, theme: e.target.value })} />
            <Button type="button" size="sm" variant="outline" onClick={searchPuzzles}><Search className="w-4 h-4 mr-1" /> Find puzzles</Button>
          </div>
          {puzzles && (
            <ul className="max-h-60 overflow-y-auto divide-y divide-border">
              {puzzles.map((p) => (
                <li key={p.id} className="py-1 flex items-center justify-between text-sm">
                  <span>{p.rating} · {p.themes.slice(0, 3).join(', ')}</span>
                  <Button type="button" size="sm" variant="ghost" onClick={() => onAdd({ type: 'PUZZLE', ref: p.id, title: `Puzzle (${p.rating}) · ${p.themes[0] || ''}` })}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </li>
              ))}
              {puzzles.length === 0 && <p className="text-sm text-muted-foreground">No puzzles in that range. Import some in the Puzzle Bank.</p>}
            </ul>
          )}
        </div>
      ) : (
        <ul className="max-h-60 overflow-y-auto divide-y divide-border">
          {lists[type].map((option) => (
            <li key={option.ref} className="py-1 flex items-center justify-between text-sm">
              <span>{option.title}</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => onAdd({ type, ...option })}><Plus className="w-4 h-4" /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
