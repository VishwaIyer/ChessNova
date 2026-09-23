import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { login } from '@/lib/auth'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

/**
 * Sign-in only: accounts are created by the academy after payment, and the login details are sent to
 * each student directly.
 */
export default function LoginPage() {
  const token = useAuthStore((s) => s.token)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (token) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(errorMessage(err, 'Could not sign in'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-4xl font-bold text-center mb-2">ChessNova</h1>
        <p className="text-center text-muted-foreground mb-8">Sign in to your academy account</p>
        <form onSubmit={handleSubmit} className="space-y-4 bg-card border border-border rounded-lg p-6">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full font-semibold">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign in'}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            No account yet? The academy creates it once your enrolment is confirmed. Forgot your password? Ask
            the academy to reset it.
          </p>
        </form>
      </div>
    </div>
  )
}
