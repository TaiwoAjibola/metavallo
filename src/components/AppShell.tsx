import { NavLink, Outlet } from 'react-router-dom'
import {
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  Home,
  Info,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { Logo } from './Logo'
import { ProfileSwitcher } from './ProfileSwitcher'
import { Avatar, Button } from './ui'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'
import { Link } from 'react-router-dom'

const NAV = [
  { to: '/', label: 'Home', short: 'Home', icon: Home, end: true },
  { to: '/health', label: 'My Health', short: 'Health', icon: HeartPulse },
  { to: '/companion', label: 'AI Companion', short: 'Ask', icon: Sparkles },
  { to: '/care', label: 'Care', short: 'Care', icon: ClipboardCheck },
  { to: '/family', label: 'Family', short: 'Family', icon: Users },
]

function Toasts() {
  const { toasts } = useApp()
  if (!toasts.length) return null
  return (
    <div className="no-print pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'error' ? TriangleAlert : toast.tone === 'success' ? CheckCircle2 : Info
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border px-4 py-3 text-[0.85rem] shadow-lg backdrop-blur',
              toast.tone === 'error'
                ? 'border-danger/25 bg-danger-soft text-danger'
                : toast.tone === 'success'
                  ? 'border-brand-200 bg-brand-50 text-brand-800'
                  : 'border-line bg-white text-ink',
            )}
          >
            <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{toast.message}</span>
          </div>
        )
      })}
    </div>
  )
}

export function AppShell() {
  const { active, demoMode, exitDemo } = useApp()

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line bg-white/80 px-5 py-6 backdrop-blur md:flex">
        <Link to="/home" aria-label="Metavallo home" className="w-fit">
          <Logo />
        </Link>

        {active && (
          <Link
            to={`/family/${active.id}`}
            className="mt-7 flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition-colors hover:border-brand-200"
          >
            <Avatar name={active.name} color={active.color} size={38} />
            <span className="min-w-0">
              <span className="block truncate text-[0.88rem] font-semibold text-ink">{active.name}</span>
              <span className="block text-[0.72rem] text-muted">View health profile</span>
            </span>
          </Link>
        )}

        <nav aria-label="Main" className="mt-6 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.88rem] font-medium transition-colors',
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-paper hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} className={isActive ? 'text-brand-600' : ''} aria-hidden="true" />
                    {item.label}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto space-y-1 border-t border-line pt-4">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.88rem] font-medium transition-colors',
                isActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-paper hover:text-ink',
              )
            }
          >
            <Settings size={19} aria-hidden="true" /> Settings
          </NavLink>
          <p className="flex items-center gap-1.5 px-3 pt-2 text-[0.68rem] leading-snug text-muted">
            <ShieldCheck size={13} className="shrink-0 text-brand-500" aria-hidden="true" />
            Private by design. Not a substitute for medical care.
          </p>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/home" aria-label="Metavallo home">
          <Logo size={28} />
        </Link>
        <ProfileSwitcher />
      </header>

      <main id="main" className="md:pl-[264px] print:pl-0">
        <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 md:px-8 md:pb-14 md:pt-9 print:p-0">
          {demoMode && (
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[0.82rem] text-brand-800">
              <span className="flex items-center gap-2">
                <Sparkles size={16} className="shrink-0 text-brand-600" aria-hidden="true" />
                You're exploring sample data. Nothing here is saved to your account.
              </span>
              <Button size="sm" variant="secondary" onClick={() => void exitDemo()} icon={<LogOut size={14} />}>
                Exit demo
              </Button>
            </div>
          )}
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/95 px-2 pt-1.5 backdrop-blur md:hidden"
      >
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[0.66rem] font-semibold transition-colors',
                  isActive ? 'text-brand-700' : 'text-muted hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('flex size-8 items-center justify-center rounded-full transition-colors', isActive && 'bg-brand-50')}>
                    <Icon size={20} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                  </span>
                  {item.short}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <Toasts />
    </div>
  )
}
