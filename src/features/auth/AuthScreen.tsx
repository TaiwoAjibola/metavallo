import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Logo, LogoMark } from '../../components/Logo'
import { Button, Field, Input } from '../../components/ui'

export function AuthScreen() {
  const { backend, enterDemo } = useApp()
  const [params] = useSearchParams()
  const cloud = backend.mode === 'cloud'
  const [mode, setMode] = useState<'signin' | 'signup'>(params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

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

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (cloud) {
        if (mode === 'signup') {
          const result = await backend.auth.signUp({ name, email, password })
          if (result.message) setNotice(result.message)
        } else {
          await backend.auth.signIn({ email, password })
        }
      } else {
        await backend.auth.signUp({ name })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-dvh bg-paper">
      <header className="fixed inset-x-0 top-4 z-40 px-4 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full border border-line/90 bg-white/85 px-4 shadow-[0_8px_30px_-18px_rgb(23_33_27/0.22)] backdrop-blur-xl sm:px-5">
          <Link to="/" aria-label="Metavallo home" className="cursor-pointer">
            <Logo size={28} />
          </Link>
          <Link
            to="/"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-[0.82rem] font-semibold text-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <ArrowLeft size={15} aria-hidden="true" /> Overview
          </Link>
        </div>
      </header>

      <div className="grid min-h-dvh md:grid-cols-[0.95fr_1.05fr]">
        {/* Brand panel */}
        <section className="relative hidden overflow-hidden bg-brand-900 px-10 py-12 text-white md:flex md:flex-col md:justify-between lg:px-16">
          <div className="landing-dots pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 top-1/4 size-[28rem] rounded-full bg-brand-600/35 blur-3xl"
          />
          <div className="relative flex items-center gap-2.5 pt-12">
            <LogoMark size={34} />
            <span className="font-display text-2xl font-semibold tracking-[-0.03em]">metavallo</span>
          </div>
          <div className="relative max-w-md">
            <span className="micro-label inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-brand-100">
              <ShieldCheck size={12} aria-hidden="true" /> Private family health
            </span>
            <h1 className="mt-6 font-display text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.035em] lg:text-[3rem]">
              Understand your health. Keep track of what matters.
            </h1>
            <p className="mt-5 text-[0.95rem] leading-relaxed text-brand-100">
              One calm place for results, records, medicines and vaccinations, for you and the people you care for.
            </p>
            <ul className="mt-9 space-y-3 text-[0.86rem] text-brand-50">
              <li className="flex items-center gap-3"><span className="size-1.5 rounded-full bg-brand-300" /> Works offline on your device</li>
              <li className="flex items-center gap-3"><span className="size-1.5 rounded-full bg-brand-300" /> Family access by consent</li>
              <li className="flex items-center gap-3"><span className="size-1.5 rounded-full bg-brand-300" /> Explains, never diagnoses</li>
            </ul>
          </div>
          <p className="relative text-[0.72rem] leading-relaxed text-brand-200">
            Metavallo explains health information. It does not diagnose conditions or replace a doctor.
          </p>
        </section>

        {/* Form */}
        <section className="flex flex-col justify-center px-5 pb-12 pt-28 sm:px-10 md:px-12 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <div style={{ '--step': 0 } as React.CSSProperties} className="mv-enter mb-8 md:hidden">
              <Logo />
            </div>
            <div style={{ '--step': 1 } as React.CSSProperties} className="mv-enter">
              <p className="micro-label text-brand-700">{cloud ? (mode === 'signup' ? 'Create account' : 'Welcome back') : 'On this device'}</p>
              <h2 className="mt-2 font-display text-[1.9rem] font-semibold tracking-[-0.03em] text-ink">
                {cloud ? (mode === 'signup' ? 'Create your account' : 'Sign in to Metavallo') : 'Welcome'}
              </h2>
              <p className="mt-2 text-[0.88rem] leading-relaxed text-muted">
                {cloud
                  ? 'Your family health space, synced securely across your devices.'
                  : 'This copy runs on this device only. Your information stays in this browser.'}
              </p>
            </div>

            <div style={{ '--step': 2 } as React.CSSProperties} className="mv-enter bezel mt-7">
              <div className="bezel-inner bezel-surface p-6 md:p-7">
                <form onSubmit={submit} className="space-y-4">
                  {(cloud ? mode === 'signup' : true) && (
                    <Field label="Your name" htmlFor="auth-name">
                      <Input
                        id="auth-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Amara Okafor"
                        autoComplete="name"
                        required={!cloud || mode === 'signup'}
                      />
                    </Field>
                  )}

                  {cloud && (
                    <>
                      <Field label="Email" htmlFor="auth-email">
                        <Input
                          id="auth-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          autoComplete="email"
                          required
                        />
                      </Field>
                      <Field label="Password" htmlFor="auth-password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
                        <div className="relative">
                          <Input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                            className="pr-12"
                            minLength={8}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((shown) => !shown)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            className="absolute right-1 top-1/2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                          >
                            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                          </button>
                        </div>
                      </Field>
                    </>
                  )}

                  {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.82rem] text-danger">{error}</p>}
                  {notice && <p className="rounded-xl bg-brand-50 px-3 py-2 text-[0.82rem] text-brand-800">{notice}</p>}

                  <Button type="submit" full size="lg" loading={busy} icon={!busy ? <ArrowRight size={17} /> : undefined}>
                    {cloud ? (mode === 'signup' ? 'Create account' : 'Sign in') : 'Continue'}
                  </Button>
                </form>

                {cloud ? (
                  <p className="mt-4 text-center text-[0.82rem] text-muted">
                    {mode === 'signup' ? 'Already have an account?' : 'New to Metavallo?'}{' '}
                    <button
                      onClick={() => {
                        setMode(mode === 'signup' ? 'signin' : 'signup')
                        setShowPassword(false)
                        setError('')
                        setNotice('')
                      }}
                      className="cursor-pointer font-semibold text-brand-700 underline-offset-2 hover:underline"
                    >
                      {mode === 'signup' ? 'Sign in' : 'Create one'}
                    </button>
                  </p>
                ) : (
                  <p className="mt-4 text-center text-[0.75rem] leading-relaxed text-muted">
                    Add Supabase keys to <code className="rounded bg-brand-50 px-1">.env.local</code> to turn on cloud accounts and sync.
                  </p>
                )}
              </div>
            </div>

            <div style={{ '--step': 3 } as React.CSSProperties} className="mv-enter mt-5 rounded-[1.5rem] border border-line bg-white/70 p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[0.92rem] font-semibold text-ink">Just looking around?</h3>
                  <p className="mt-0.5 text-[0.8rem] leading-relaxed text-muted">
                    Explore a fictional family with records, medicines and vaccinations. No account or email needed.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                full
                className="mt-3"
                loading={demoBusy}
                onClick={startDemo}
                icon={!demoBusy ? <Sparkles size={16} /> : undefined}
              >
                Explore with sample data
              </Button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[0.7rem] text-muted">
                <ShieldCheck size={12} aria-hidden="true" /> Demo data stays on this device.
              </p>
            </div>

            <p className="mt-8 border-t border-line pt-4 text-[0.7rem] leading-relaxed text-muted">
              By continuing you understand that Metavallo provides health information, not medical advice, diagnosis or
              treatment. In an emergency, contact local emergency services.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
