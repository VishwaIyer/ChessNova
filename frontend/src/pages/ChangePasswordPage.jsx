import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { changePassword, logout } from '@/lib/auth'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

/** Shown on first sign-in (temporary password) and from the account menu. */
export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (next.length < 10) return setError('Use at least 10 characters.')
    if (next !== confirm) return setError('The two new passwords do not match.')
    setBusy(true)
    try {
      await changePassword(current, next)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const firstTime = user?.mustChangePassword
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 bg-card border border-border rounded-lg p-6">
        <h1 className="text-2xl font-bold">{firstTime ? 'Choose your password' : 'Change password'}</h1>
        {firstTime && (
          <p className="text-sm text-muted-foreground">
            Welcome, {user.fullName}. You signed in with a temporary password; please choose your own to continue.
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="current">{firstTime ? 'Temporary password' : 'Current password'}</Label>
          <Input id="current" type="password" autoComplete="current-password" value={current}
            onChange={(e) => setCurrent(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="next">New password (10+ characters)</Label>
          <Input id="next" type="password" autoComplete="new-password" value={next}
            onChange={(e) => setNext(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Repeat new password</Label>
          <Input id="confirm" type="password" autoComplete="new-password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full font-semibold">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save password'}
        </Button>
        <button type="button" onClick={logout} className="w-full text-sm text-muted-foreground hover:text-foreground">
          Sign out
        </button>
      </form>
    </div>
  )
}
