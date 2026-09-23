import { useState } from 'react'
import { KeyRound, Loader2, MessageSquarePlus, Search, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field, PasswordReveal, Select } from '@/components/common/Form'
import { useApi } from '@/hooks/useApi'
import { admin, BATCHES } from '@/lib/admin'
import { errorMessage } from '@/lib/api'

/**
 * Enrolment: once sales confirm a payment, an admin creates the student here, picks their batch and
 * passes on the temporary password shown once.
 */
export default function AdminStudents() {
  const [batch, setBatch] = useState('')
  const [q, setQ] = useState('')
  const { data, error, loading, reload } = useApi(() => admin.listStudents({ batch: batch || undefined, q: q || undefined }), [batch])
  const [creating, setCreating] = useState(false)
  const [credentials, setCredentials] = useState(null)
  const [selected, setSelected] = useState(null)

  return (
    <div className="space-y-6">
      <PageHeader title="Students" description="Create accounts for students whose payment has been confirmed."
        actions={<Button onClick={() => { setCreating(true); setCredentials(null) }}><UserPlus className="w-4 h-4 mr-2" /> New student</Button>} />

      {credentials && <PasswordReveal {...credentials} onClose={() => setCredentials(null)} />}
      {creating && <CreateStudent onCancel={() => setCreating(false)} onCreated={(c) => { setCreating(false); setCredentials(c); reload() }} />}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <form className="flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); reload() }}>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search students" />
            <Select value={batch} onChange={setBatch} aria-label="Batch" options={[{ value: '', label: 'All batches' }, ...BATCHES]} />
            <Button type="submit" variant="outline"><Search className="w-4 h-4" /></Button>
          </form>
          {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Batch</TableHead>
                  <TableHead className="text-right">Rating</TableHead><TableHead>Status</TableHead><TableHead />
                </TableRow></TableHeader>
                <TableBody>
                  {data.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.fullName}</TableCell>
                      <TableCell>{s.email}</TableCell>
                      <TableCell>{s.batchName}</TableCell>
                      <TableCell className="text-right">{s.clubRating} / {s.puzzleRating}</TableCell>
                      <TableCell>
                        {!s.active ? <Badge variant="destructive">Disabled</Badge>
                          : s.mustChangePassword ? <Badge variant="secondary">Not signed in yet</Badge>
                          : <Badge variant="outline">Active</Badge>}
                      </TableCell>
                      <TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => setSelected(s)}>Manage</Button></TableCell>
                    </TableRow>
                  ))}
                  {data.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No students found.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {selected && (
        <ManageStudent student={selected} onClose={() => setSelected(null)}
          onChanged={(updated) => { setSelected(updated); reload() }} onPassword={(c) => setCredentials(c)} />
      )}
    </div>
  )
}

function CreateStudent({ onCancel, onCreated }) {
  const [form, setForm] = useState({ fullName: '', email: '', batch: BATCHES[0].value })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const created = await admin.createStudent(form)
      onCreated({ email: created.student.email, password: created.temporaryPassword })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">New student</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-3">
          <Field label="Full name" htmlFor="s-name"><Input id="s-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          <Field label="Email" htmlFor="s-email"><Input id="s-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Batch (what they paid for)" htmlFor="s-batch"><Select id="s-batch" value={form.batch} onChange={(batch) => setForm({ ...form, batch })} options={BATCHES} /></Field>
          <div className="md:col-span-3 flex items-center gap-2">
            <Button type="submit" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create account'}</Button>
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Notice kind="error">{error}</Notice>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function ManageStudent({ student, onClose, onChanged, onPassword }) {
  const [name, setName] = useState(student.fullName)
  const [batch, setBatch] = useState(student.batch)
  const [note, setNote] = useState('')
  const notes = useApi(() => admin.listNotes(student.id), [student.id])
  const [message, setMessage] = useState({ kind: 'info', text: '' })

  async function act(fn, success) {
    setMessage({ kind: 'info', text: '' })
    try {
      const result = await fn()
      if (success) setMessage({ kind: 'success', text: success })
      return result
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
      return null
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{student.fullName}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{student.email} · {student.gamesPlayed} games · last sign-in {student.lastLoginAt ? new Date(student.lastLoginAt).toLocaleString() : 'never'}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" htmlFor="m-name"><Input id="m-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Batch" htmlFor="m-batch"><Select id="m-batch" value={batch} onChange={setBatch} options={BATCHES} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => { const u = await act(() => admin.updateStudent(student.id, { fullName: name, batch }), 'Saved.'); if (u) onChanged(u) }}>Save</Button>
          <Button variant="outline" onClick={async () => { const r = await act(() => admin.resetStudentPassword(student.id)); if (r) { onPassword({ email: r.email, password: r.temporaryPassword }); onClose() } }}>
            <KeyRound className="w-4 h-4 mr-2" /> Reset password
          </Button>
          <Button variant="outline" className={student.active ? 'text-red-400' : ''}
            onClick={async () => { const u = await act(() => admin.updateStudent(student.id, { active: !student.active }), student.active ? 'Account disabled.' : 'Account enabled.'); if (u) onChanged(u) }}>
            {student.active ? 'Disable account' : 'Enable account'}
          </Button>
        </div>
        <Notice kind={message.kind}>{message.text}</Notice>

        <div className="border-t border-border pt-4 space-y-3">
          <p className="font-semibold">Coach notes (shown on the student's dashboard)</p>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Feedback for the student…" />
          <Button size="sm" disabled={!note.trim()} onClick={async () => { if (await act(() => admin.addNote(student.id, note.trim()))) { setNote(''); notes.reload() } }}>
            <MessageSquarePlus className="w-4 h-4 mr-2" /> Add note
          </Button>
          {notes.data?.map((n) => (
            <div key={n.id} className="border-l-2 border-primary pl-3 text-sm">
              <p className="whitespace-pre-wrap">{n.content}</p>
              <p className="text-xs text-muted-foreground">{n.authorName} · {new Date(n.createdAt).toLocaleDateString()}{' '}
                <button type="button" className="text-red-400 hover:underline ml-2" onClick={async () => { await act(() => admin.deleteNote(n.id)); notes.reload() }}>Delete</button>
              </p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
