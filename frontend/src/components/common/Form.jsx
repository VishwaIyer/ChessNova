import { Label } from '@/components/ui/label'

/** Small form helpers shared by the admin screens. */
export function Field({ label, htmlFor, hint, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function Select({ id, value, onChange, options, ...rest }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" {...rest}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

/** Shows a temporary password once, with a copy button, so the admin can pass it on by hand. */
export function PasswordReveal({ email, password, onClose }) {
  return (
    <div className="rounded-lg border border-primary bg-primary/10 p-4 space-y-2" role="status">
      <p className="font-semibold">Login details for {email}</p>
      <p className="text-sm">Temporary password (shown only now — the student must change it on first sign-in):</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="text-lg bg-background rounded px-3 py-1 select-all">{password}</code>
        <button type="button" className="text-sm text-primary hover:underline"
          onClick={() => navigator.clipboard?.writeText(`Email: ${email}\nTemporary password: ${password}\nSign in at: ${window.location.origin}`)}>
          Copy login details
        </button>
      </div>
      {onClose && <button type="button" onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground">Done</button>}
    </div>
  )
}
