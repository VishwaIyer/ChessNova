import { useState } from 'react'
import { KeyRound, Loader2, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ErrorState, Loading, Notice, PageHeader } from '@/components/common/States'
import { Field, PasswordReveal } from '@/components/common/Form'
import { useApi } from '@/hooks/useApi'
import { admin } from '@/lib/admin'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

/** Admin accounts: the people who manage students, classes, assignments and tournaments. */
export default function AdminStaff() {
  const me = useAuthStore((s) => s.user)
  const { data, error, loading, reload } = useApi(admin.listAdmins)
  const [form, setForm] = useState({ fullName: '', email: '' })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: 'info', text: '' })
  const [credentials, setCredentials] = useState(null)

  async function act(fn) {
    setMessage({ kind: 'info', text: '' })
    try {
      return await fn()
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
      return null
    }
  }

  async function create(e) {
    e.preventDefault()
    setBusy(true)
    const created = await act(() => admin.createAdmin(form))
    setBusy(false)
    if (created) {
      setCredentials({ email: created.admin.email, password: created.temporaryPassword })
      setForm({ fullName: '', email: '' })
      reload()
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Staff accounts" description="Admins can manage everything in ChessNova. Keep this list short." />
      {credentials && <PasswordReveal {...credentials} onClose={() => setCredentials(null)} />}
      <Card>
        <CardHeader><CardTitle className="text-lg">Add an admin</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid gap-4 md:grid-cols-3 items-end">
            <Field label="Full name" htmlFor="a-name"><Input id="a-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
            <Field label="Email" htmlFor="a-email"><Input id="a-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Button type="submit" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><UserPlus className="w-4 h-4 mr-2" /> Create admin</>}</Button>
          </form>
          <div className="mt-2"><Notice kind={message.kind}>{message.text}</Notice></div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {data.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.fullName}{a.id === me?.id && <span className="text-muted-foreground"> (you)</span>}</TableCell>
                    <TableCell>{a.email}</TableCell>
                    <TableCell>{a.active ? <Badge variant="outline">Active</Badge> : <Badge variant="destructive">Disabled</Badge>}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {a.id !== me?.id && (
                        <>
                          <Button size="sm" variant="ghost" onClick={async () => { const r = await act(() => admin.resetAdminPassword(a.id)); if (r) setCredentials({ email: r.email, password: r.temporaryPassword }) }}>
                            <KeyRound className="w-4 h-4 mr-1" /> Reset password
                          </Button>
                          <Button size="sm" variant="ghost" onClick={async () => { if (await act(() => admin.setAdminActive(a.id, !a.active))) reload() }}>
                            {a.active ? 'Disable' : 'Enable'}
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
