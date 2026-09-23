import { AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground" role="status">
      <Loader2 className="w-5 h-5 animate-spin" /> {label}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center" role="alert">
      <AlertCircle className="w-8 h-8 text-red-400" />
      <p className="text-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
      {Icon && <Icon className="w-10 h-10 opacity-50" />}
      <p className="text-foreground">{title}</p>
      {children && <div className="text-sm max-w-md">{children}</div>}
    </div>
  )
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{title}</h1>
        {description && <p className="text-muted-foreground mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Inline success / error line under a form or action. */
export function Notice({ kind = 'info', children }) {
  if (!children) return null
  const color = kind === 'error' ? 'text-red-400' : kind === 'success' ? 'text-green-400' : 'text-muted-foreground'
  return (
    <p className={`text-sm ${color}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  )
}
