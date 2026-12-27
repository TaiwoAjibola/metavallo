import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  FileLock2,
  HeartPulse,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Logo } from '../../components/Logo'
import { Button } from '../../components/ui'
import { cn } from '../../lib/utils'
import { DestinationGlyph, LandingVisual } from './LandingVisual'

const DESTINATIONS = [
  {
    id: 'home',
    label: 'Home',
    title: 'Only what matters today',
    body: 'A quiet starting point that surfaces the medicine due now, the follow-up coming up, and the record you just added.',
    note: 'No noisy feeds. No streaks to keep.',
    tone: 'bg-brand-900 text-white',
  },
  {
    id: 'health',
    label: 'My Health',
    title: 'Your records, in order',
    body: 'Keep lab reports, scans and notes in one place. Compare results across time and see recurring findings clearly.',
    note: 'Originals are kept; nothing is overwritten.',
    tone: 'bg-brand-50 text-brand-900',
  },
  {
    id: 'companion',
    label: 'AI Companion',
    title: 'Plain language, careful boundaries',
    body: 'Ask what a report means or what a medical term refers to. Answers explain, never diagnose or change a dose.',
    note: 'Emergency red flags are caught locally, before the AI.',
    tone: 'bg-paper text-ink',
  },
  {
    id: 'care',
    label: 'Care',
    title: 'Medicines, vaccines, visits',
    body: 'Dose times, taken and missed history, refill reminders and the Nigeria routine immunisation guide for children.',
    note: 'Downloadable records for your next appointment.',
    tone: 'bg-brand-50 text-brand-900',
  },
  {
    id: 'family',
    label: 'Family',
    title: 'One account, many private profiles',
    body: 'Give each person their own health space. Invite a spouse or caregiver with consent-based access you can remove anytime.',
    note: 'Access rules are enforced in the database.',
    tone: 'bg-paper text-ink',
  },
]

const PRINCIPLES = [
  {
    icon: CloudOff,
    title: 'Works without a connection',
    body: 'The app shell is cached and your records stay readable offline. Add a report when you have data; it syncs when you do.',
    className: 'md:col-span-2 bg-brand-800 text-white landing-dots',
    accent: 'text-brand-200',
  },
  {
    icon: FileLock2,
    title: 'Private files',
    body: 'Uploads live in a non-public bucket and open through short-lived signed links.',
    className: 'bg-brand-50 text-ink',
    accent: 'text-brand-700',
  },
  {
    icon: ShieldCheck,
    title: 'Explain, never diagnose',
    body: 'AI answers stay within strict clinical boundaries and never replace a doctor.',
    className: 'bg-white text-ink',
    accent: 'text-brand-700',
  },
  {
    icon: Users,
    title: 'Consent by design',
    body: 'Row-level security allows only the owner and invited caregivers to see a profile.',
    className: 'bg-white landing-grid text-ink',
    accent: 'text-brand-700',
  },
  {
    icon: Smartphone,
    title: 'Built for low-data life',
    body: 'Installable as a PWA, readable at 16px, with a larger-text mode and voice input where supported.',
    className: 'bg-brand-50 text-ink',
    accent: 'text-brand-700',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Create your space',
    body: 'Sign in with email and password, or open the sample family first to look around.',
  },
  {
    number: '02',
    title: 'Add your people',
    body: 'Start with yourself, then add children, a spouse or parents as separate profiles.',
  },
  {
    number: '03',
    title: 'Bring your records',
    body: 'Upload a PDF or photo of a report and get a calm, plain-language explanation.',
  },
]

function Reveal({ children, step = 0, className }: { children: ReactNode; step?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      el.dataset.visible = 'true'
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.visible = 'true'
          observer.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={cn('mv-reveal', className)} style={{ '--step': step } as React.CSSProperties}>
      {children}
    </div>
  )
}

function PrimaryCta({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-brand-600 py-2 pl-6 pr-2 text-[0.92rem] font-semibold text-white transition-colors duration-200 hover:bg-brand-700 active:scale-[0.985]"
    >
      {children}
      <span className="flex size-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
        <ArrowRight size={17} aria-hidden="true" />
      </span>
    </button>
  )
}

export function LandingPage() {
  const { enterDemo } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeDestination, setActiveDestination] = useState(0)
  const [demoBusy, setDemoBusy] = useState(false)
  const [error, setError] = useState('')

  const startDemo = async () => {
    setDemoBusy(true)
    setError('')
    try {
      await enterDemo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the sample view. Please try again.')
    } finally {
      setDemoBusy(false)
    }
  }

  const destination = DESTINATIONS[activeDestination]

  return (
    <div id="overview" className="min-h-dvh bg-paper text-ink">
      {/* Floating island navigation */}
      <header className="fixed inset-x-0 top-4 z-40 px-4 sm:px-6">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between rounded-full border border-line/90 bg-white/85 px-4 shadow-[0_8px_30px_-18px_rgb(23_33_27/0.22)] backdrop-blur-xl sm:px-5">
          <Link to="/" aria-label="Metavallo home" className="cursor-pointer">
            <Logo size={30} />
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-7 text-[0.85rem] font-medium text-muted lg:flex">
            <a className="cursor-pointer transition-colors hover:text-brand-700" href="#inside">The app</a>
            <a className="cursor-pointer transition-colors hover:text-brand-700" href="#principles">Privacy</a>
            <a className="cursor-pointer transition-colors hover:text-brand-700" href="#start">How it starts</a>
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Link
              to="/auth"
              className="cursor-pointer rounded-full px-4 py-2 text-[0.85rem] font-semibold text-ink transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              Sign in
            </Link>
            <Link
              to="/auth?mode=signup"
              className="cursor-pointer rounded-full bg-brand-600 px-5 py-2.5 text-[0.85rem] font-semibold text-white transition-colors hover:bg-brand-700 active:scale-[0.985]"
            >
              Create account
            </Link>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-brand-50 md:hidden"
          >
            <span className="relative block size-5">
              <span
                className={cn(
                  'absolute left-0 top-[7px] h-[2px] w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  menuOpen && 'translate-y-[3px] rotate-45',
                )}
              />
              <span
                className={cn(
                  'absolute bottom-[7px] left-0 h-[2px] w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  menuOpen && '-translate-y-[3px] -rotate-45',
                )}
              />
            </span>
          </button>
        </div>
      </header>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div className="mv-swap fixed inset-0 z-30 flex flex-col justify-center bg-white/95 px-7 pt-20 backdrop-blur-2xl md:hidden">
          <nav aria-label="Mobile" className="space-y-1">
            {[
              { label: 'The app', href: '#inside' },
              { label: 'Privacy', href: '#principles' },
              { label: 'How it starts', href: '#start' },
            ].map((item, index) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                style={{ '--step': index } as React.CSSProperties}
                className="mv-enter block cursor-pointer border-b border-line py-4 font-display text-2xl font-semibold tracking-[-0.02em] text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-8 space-y-3">
            <Link
              to="/auth?mode=signup"
              onClick={() => setMenuOpen(false)}
              className="flex h-12 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-[0.92rem] font-semibold text-white"
            >
              Create account
            </Link>
            <Link
              to="/auth"
              onClick={() => setMenuOpen(false)}
              className="flex h-12 cursor-pointer items-center justify-center rounded-full border border-line text-[0.92rem] font-semibold text-ink"
            >
              Sign in
            </Link>
          </div>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              void startDemo()
            }}
            className="mt-4 cursor-pointer text-center text-[0.88rem] font-semibold text-brand-700 underline underline-offset-4"
          >
            Explore with sample data
          </button>
        </div>
      )}

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden pt-28 pb-14 md:pt-36 md:pb-20">
          <div className="landing-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-40 -top-40 size-[36rem] rounded-full bg-brand-200/35 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8 lg:px-6">
            <div className="max-w-2xl">
              <div
                style={{ '--step': 0 } as React.CSSProperties}
                className="mv-enter inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[0.72rem] font-semibold text-brand-800"
              >
                <ShieldCheck size={14} aria-hidden="true" />
                Private family health companion
              </div>
              <h1
                style={{ '--step': 1 } as React.CSSProperties}
                className="mv-enter mt-6 font-display text-[2.55rem] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[3rem] lg:text-[3.15rem]"
              >
                Understand your health.
                <span className="block text-brand-700">Keep track of what matters.</span>
              </h1>
              <p
                style={{ '--step': 2 } as React.CSSProperties}
                className="mv-enter mt-5 max-w-[46ch] text-[1rem] leading-relaxed text-muted"
              >
                Results, records, medicines and vaccinations — organised for you and the people you care for.
              </p>
              <div
                style={{ '--step': 3 } as React.CSSProperties}
                className="mv-enter mt-8 flex flex-wrap items-center gap-3"
              >
                <PrimaryCta onClick={startDemo}>{demoBusy ? 'Opening…' : 'Explore with sample data'}</PrimaryCta>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-6 text-[0.92rem] font-semibold text-ink transition-colors duration-200 hover:border-brand-300 hover:bg-brand-50 active:scale-[0.985]"
                >
                  Create account
                </Link>
              </div>
              {error && <p className="mt-4 text-[0.82rem] text-danger">{error}</p>}
              <div
                style={{ '--step': 4 } as React.CSSProperties}
                className="mv-enter mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.76rem] text-muted"
              >
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-600" aria-hidden="true" /> No account to look around</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-600" aria-hidden="true" /> Offline-ready</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-600" aria-hidden="true" /> Explains, never diagnoses</span>
              </div>
            </div>

            <div style={{ '--step': 2 } as React.CSSProperties} className="mv-enter flex justify-center lg:justify-end">
              <LandingVisual />
            </div>
          </div>
        </section>

        {/* Five destinations — interactive selector */}
        <section id="inside" className="border-t border-line bg-white py-24 md:py-32">
          <div className="mx-auto max-w-6xl px-5 lg:px-6">
            <Reveal>
              <h2 className="max-w-[24ch] font-display text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-ink md:text-[2.6rem]">
                Five places. One calm system.
              </h2>
              <p className="mt-3 max-w-[56ch] text-[0.94rem] leading-relaxed text-muted">
                Everything in Metavallo lives in one of five destinations, built around the way a family actually cares for itself.
              </p>
            </Reveal>

            <Reveal step={1} className="mt-12 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
              <div role="tablist" aria-label="App destinations" className="space-y-1.5">
                {DESTINATIONS.map((item, index) => {
                  const selected = index === activeDestination
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveDestination(index)}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors duration-200',
                        selected ? 'bg-brand-50 text-brand-900' : 'text-muted hover:bg-paper hover:text-ink',
                      )}
                    >
                      <span className="font-mono text-[0.72rem] tabular text-muted">0{index + 1}</span>
                      <span className={cn('flex size-10 items-center justify-center rounded-xl', selected ? 'bg-brand-600 text-white' : 'bg-paper text-brand-700')}>
                        <DestinationGlyph id={item.id} />
                      </span>
                      <span className="font-display text-[1rem] font-semibold">{item.label}</span>
                      <ArrowRight
                        size={16}
                        className={cn('ml-auto transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]', selected ? 'translate-x-0 text-brand-700' : '-translate-x-1 opacity-0')}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
              </div>

              <div className="bezel h-fit">
                <div className={cn('bezel-inner mv-swap flex min-h-[340px] flex-col justify-between p-7 md:p-9', destination.tone)}>
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex size-12 items-center justify-center rounded-2xl border border-current/15 bg-white/10">
                        <DestinationGlyph id={destination.id} />
                      </span>
                      <span className="micro-label opacity-70">0{activeDestination + 1} · {destination.label}</span>
                    </div>
                    <h3 className="mt-7 font-display text-[1.65rem] font-semibold leading-tight tracking-[-0.025em] md:text-[2rem]">
                      {destination.title}
                    </h3>
                    <p className="mt-4 max-w-[48ch] text-[0.92rem] leading-relaxed opacity-80">{destination.body}</p>
                  </div>
                  <p className="mt-8 flex items-center gap-2 border-t border-current/15 pt-4 text-[0.8rem] font-medium opacity-80">
                    <CheckCircle2 size={15} aria-hidden="true" /> {destination.note}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Privacy & architecture — asymmetric bento */}
        <section id="principles" className="py-24 md:py-32">
          <div className="mx-auto max-w-6xl px-5 lg:px-6">
            <Reveal>
              <h2 className="max-w-[22ch] font-display text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-ink md:text-[2.6rem]">
                Private by architecture
              </h2>
              <p className="mt-3 max-w-[56ch] text-[0.94rem] leading-relaxed text-muted">
                Health information needs restraint. These are the choices built into the app, not promises added at the end.
              </p>
            </Reveal>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {PRINCIPLES.map((item, index) => {
                const Icon = item.icon
                return (
                  <Reveal key={item.title} step={index % 3} className={cn('rounded-[1.5rem] p-7', item.className)}>
                    <span className={cn('flex size-11 items-center justify-center rounded-2xl border border-current/10 bg-white/10', item.accent)}>
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <h3 className="mt-6 font-display text-[1.1rem] font-semibold tracking-[-0.02em]">{item.title}</h3>
                    <p className="mt-2 text-[0.85rem] leading-relaxed opacity-75">{item.body}</p>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>

        {/* How it starts — horizontal sequence */}
        <section id="start" className="border-t border-line bg-white py-24 md:py-32">
          <div className="mx-auto max-w-6xl px-5 lg:px-6">
            <Reveal>
              <h2 className="font-display text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-ink md:text-[2.6rem]">
                How it starts
              </h2>
            </Reveal>
            <Reveal step={1} className="mt-12 grid gap-8 md:grid-cols-3 md:gap-0">
              {STEPS.map((step, index) => (
                <div
                  key={step.number}
                  className={cn(
                    'relative pr-6 md:pr-8',
                    index < STEPS.length - 1 && 'md:border-r md:border-line',
                  )}
                >
                  <span className="font-mono text-[0.78rem] font-semibold tracking-[0.16em] text-brand-600">{step.number}</span>
                  <h3 className="mt-4 font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">{step.title}</h3>
                  <p className="mt-2 max-w-[36ch] text-[0.88rem] leading-relaxed text-muted">{step.body}</p>
                </div>
              ))}
            </Reveal>

            <Reveal step={2} className="mt-14 flex flex-wrap items-center gap-4 rounded-[1.75rem] border border-brand-100 bg-brand-50/70 p-7 md:p-9">
              <div className="flex-1">
                <h3 className="font-display text-[1.4rem] font-semibold tracking-[-0.025em] text-brand-900">
                  Start with your own records.
                </h3>
                <p className="mt-1.5 text-[0.88rem] text-brand-800/80">
                  Explore the sample family first, or create a private account of your own.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  loading={demoBusy}
                  onClick={startDemo}
                  icon={!demoBusy ? <Sparkles size={16} /> : undefined}
                >
                  Explore with sample data
                </Button>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full border border-brand-200 bg-white px-6 text-[0.92rem] font-semibold text-brand-900 transition-colors hover:bg-brand-50"
                >
                  Create account
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 md:flex-row md:items-center md:justify-between lg:px-6">
          <div>
            <Logo size={26} />
            <p className="mt-3 max-w-[64ch] text-[0.74rem] leading-relaxed text-muted">
              Metavallo explains health information. It does not diagnose conditions, prescribe medicine, or replace a doctor.
              In an emergency, contact local emergency services.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.8rem] font-semibold text-muted">
            <a className="cursor-pointer transition-colors hover:text-brand-700" href="#inside">The app</a>
            <a className="cursor-pointer transition-colors hover:text-brand-700" href="#principles">Privacy</a>
            <Link className="cursor-pointer transition-colors hover:text-brand-700" to="/auth">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
