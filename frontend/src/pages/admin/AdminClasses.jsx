import { useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field, Select } from '@/components/common/Form'
import { fromLocalInput, toLocalInput } from '@/lib/dates'
import { useApi } from '@/hooks/useApi'
import { admin, batchLabel, BATCHES } from '@/lib/admin'
import { errorMessage } from '@/lib/api'

const emptyClass = () => ({ batch: BATCHES[0].value, title: '', description: '', startsAt: '', durationMinutes: 60, meetingLink: '' })
const emptyRecording = () => ({ batch: BATCHES[0].value, title: '', videoUrl: '', recordedAt: '', durationMinutes: '' })

/** Schedule live classes (with their Zoom/Meet links) and publish recordings for each batch. */
export default function AdminClasses() {
  const classes = useApi(admin.listClasses)
  const recordings = useApi(admin.listRecordings)
  const [classForm, setClassForm] = useState(null) // { id?, ...fields }
  const [recordingForm, setRecordingForm] = useState(null)

  return (
    <div className="space-y-6">
      <PageHeader title="Classes & recordings" description="Students only see the classes and recordings of their own batch." />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Classes</CardTitle>
          <Button size="sm" onClick={() => setClassForm(emptyClass())}><Plus className="w-4 h-4 mr-1" /> Schedule class</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {classForm && <ClassForm initial={classForm} onDone={() => { setClassForm(null); classes.reload() }} onCancel={() => setClassForm(null)} />}
          {classes.loading && !classes.data ? <Loading /> : classes.error ? <ErrorState message={classes.error} onRetry={classes.reload} /> : (
            <ul className="divide-y divide-border">
              {classes.data.map((c) => (
                <li key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{c.title} <span className="text-xs text-muted-foreground">· {batchLabel(c.batch)}</span></p>
                    <p className="text-sm text-muted-foreground">{new Date(c.startsAt).toLocaleString()} · {c.durationMinutes} min</p>
                  </div>
                  <span className="flex gap-1">
                    <Button size="sm" variant="ghost" aria-label="Edit class" onClick={() => setClassForm({ ...c, startsAt: toLocalInput(c.startsAt) })}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete class" onClick={async () => { if (window.confirm(`Delete "${c.title}"?`)) { await admin.deleteClass(c.id); classes.reload() } }}><Trash2 className="w-4 h-4 text-red-400" /></Button>
                  </span>
                </li>
              ))}
              {classes.data.length === 0 && <p className="text-sm text-muted-foreground">No classes yet.</p>}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Recordings</CardTitle>
          <Button size="sm" onClick={() => setRecordingForm(emptyRecording())}><Plus className="w-4 h-4 mr-1" /> Add recording</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {recordingForm && <RecordingForm initial={recordingForm} onDone={() => { setRecordingForm(null); recordings.reload() }} onCancel={() => setRecordingForm(null)} />}
          {recordings.loading && !recordings.data ? <Loading /> : recordings.error ? <ErrorState message={recordings.error} onRetry={recordings.reload} /> : (
            <ul className="divide-y divide-border">
              {recordings.data.map((r) => (
                <li key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <a href={r.videoUrl} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{r.title}</a>
                    <p className="text-sm text-muted-foreground">{batchLabel(r.batch)}{r.recordedAt ? ` · ${new Date(r.recordedAt).toLocaleDateString()}` : ''}</p>
                  </div>
                  <span className="flex gap-1">
                    <Button size="sm" variant="ghost" aria-label="Edit recording" onClick={() => setRecordingForm({ ...r, recordedAt: toLocalInput(r.recordedAt), durationMinutes: r.durationMinutes ?? '' })}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete recording" onClick={async () => { if (window.confirm(`Delete "${r.title}"?`)) { await admin.deleteRecording(r.id); recordings.reload() } }}><Trash2 className="w-4 h-4 text-red-400" /></Button>
                  </span>
                </li>
              ))}
              {recordings.data.length === 0 && <p className="text-sm text-muted-foreground">No recordings yet.</p>}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ClassForm({ initial, onDone, onCancel }) {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await admin.saveClass(form.id, { ...form, startsAt: fromLocalInput(form.startsAt), durationMinutes: Number(form.durationMinutes) })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 rounded-lg border border-border p-4">
      <Field label="Batch" htmlFor="c-batch"><Select id="c-batch" value={form.batch} onChange={set('batch')} options={BATCHES} /></Field>
      <Field label="Title" htmlFor="c-title"><Input id="c-title" required value={form.title} onChange={set('title')} /></Field>
      <Field label="Starts at (your local time)" htmlFor="c-start"><Input id="c-start" type="datetime-local" required value={form.startsAt} onChange={set('startsAt')} /></Field>
      <Field label="Length (minutes)" htmlFor="c-length"><Input id="c-length" type="number" min={15} max={480} required value={form.durationMinutes} onChange={set('durationMinutes')} /></Field>
      <div className="md:col-span-2"><Field label="Meeting link (Zoom, Google Meet…)" htmlFor="c-link"><Input id="c-link" type="url" required value={form.meetingLink} onChange={set('meetingLink')} placeholder="https://zoom.us/j/…" /></Field></div>
      <div className="md:col-span-2"><Field label="Description (optional)" htmlFor="c-desc"><Textarea id="c-desc" value={form.description || ''} onChange={set('description')} /></Field></div>
      <div className="md:col-span-2 flex items-center gap-2">
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? 'Save changes' : 'Schedule'}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Notice kind="error">{error}</Notice>
      </div>
    </form>
  )
}

function RecordingForm({ initial, onDone, onCancel }) {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await admin.saveRecording(form.id, {
        ...form,
        recordedAt: fromLocalInput(form.recordedAt),
        durationMinutes: form.durationMinutes === '' ? null : Number(form.durationMinutes),
      })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 rounded-lg border border-border p-4">
      <Field label="Batch" htmlFor="r-batch"><Select id="r-batch" value={form.batch} onChange={set('batch')} options={BATCHES} /></Field>
      <Field label="Title" htmlFor="r-title"><Input id="r-title" required value={form.title} onChange={set('title')} /></Field>
      <div className="md:col-span-2"><Field label="Video link" htmlFor="r-url"><Input id="r-url" type="url" required value={form.videoUrl} onChange={set('videoUrl')} placeholder="https://…" /></Field></div>
      <Field label="Recorded on" htmlFor="r-date"><Input id="r-date" type="datetime-local" value={form.recordedAt} onChange={set('recordedAt')} /></Field>
      <Field label="Length (minutes)" htmlFor="r-length"><Input id="r-length" type="number" min={1} max={600} value={form.durationMinutes} onChange={set('durationMinutes')} /></Field>
      <div className="md:col-span-2 flex items-center gap-2">
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? 'Save changes' : 'Add recording'}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Notice kind="error">{error}</Notice>
      </div>
    </form>
  )
}
