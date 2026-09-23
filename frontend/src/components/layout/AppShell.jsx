import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { logout } from '@/lib/auth'

/**
 * Page frame with navigation: a sidebar on large screens and a slide-out menu on phones.
 * `nav` is a list of { to, label, icon, end } entries; `banner` is shown above the page content.
 */
export default function AppShell({ nav, banner, subtitle }) {
  const [open, setOpen] = useState(false)
  const user = useAuthStore((s) => s.user)

  const links = (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`
          }
        >
          {Icon && <Icon className="w-4 h-4 shrink-0" />}
          {label}
        </NavLink>
      ))}
    </nav>
  )

  const account = (
    <div className="border-t border-border pt-4 mt-4">
      <p className="text-sm text-foreground truncate">{user?.fullName}</p>
      {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
      <button
        type="button"
        onClick={logout}
        className="mt-3 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      {/* Phone / tablet top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card px-4 h-14">
        <span className="text-lg font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
          ChessNova
        </span>
        <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="p-2">
          <Menu className="w-6 h-6" />
        </button>
      </header>

      {/* Slide-out menu on small screens */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-card border-r border-border p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="text-lg font-bold">ChessNova</span>
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            {links}
            {account}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-border bg-card p-4 h-screen sticky top-0 overflow-y-auto">
        <span className="text-xl font-bold mb-8 pl-2" style={{ fontFamily: 'Playfair Display, serif' }}>
          ChessNova
        </span>
        <div className="flex-1">{links}</div>
        {account}
      </aside>

      <main className="flex-1 min-w-0">
        {banner}
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
