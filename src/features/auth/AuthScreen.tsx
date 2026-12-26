import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, HeartPulse, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Logo, LogoMark } from '../../components/Logo'
import { Button, Field, Input } from '../../components/ui'

export function AuthScreen() {
  const { backend } = useApp()
  const cloud = backend.mode === 'cloud'
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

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
    <div className="grid min-h-dvh md:grid-cols-[1.02fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-brand-800 px-10 py-12 text-white md:flex md:flex-col md:justify-between lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-600/50 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 size-[26rem] rounded-full bg-brand-700/60 blur-3xl"
        />
        <div className="relative flex items-center gap-2.5">
          <LogoMark size={34} />
          <span className="font-display text-2xl font-semibold tracking-[-0.03em]">metavallo</span>
        </div>
        <div className="relative max-w-md">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[0.72rem] font-semibold tracking-wide">
            <HeartPulse size={13} aria-hidden="true" /> Family health companion
          </p>
          <h1 className="text-[2.4rem] font-semibold leading-[1.1] tracking-[-0.03em] lg:text-[2.8rem]">
            Understand your health. Keep track of what matters.
          </h1>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-brand-100">
            One calm place for your results, records, medicines and vaccinations, for you and the people you care for.
          </p>
          <ul className="mt-8 space-y-3.5 text-[0.88rem] text-brand-50">
            <li className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10"><Users size={16} aria-hidden="true" /></span>
              Separate, private profiles for your whole family
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10"><Sparkles size={16} aria-hidden="true" /></span>
              Medical reports explained in plain language
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10"><ShieldCheck size={16} aria-hidden="true" /></span>
              Works offline. Your records stay yours.
            </li>
          </ul>
        </div>
        <p className="relative text-[0.7rem] leading-relaxed text-brand-200">
          Metavallo explains health information. It does not diagnose conditions or replace a doctor.
        </p>
      </section>

      {/* Form */}
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10 md:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 md:hidden">
            <Logo />
          </div>
          <h2 className="text-[1.7rem] font-semibold tracking-[-0.02em] text-ink">
            {cloud ? (mode === 'signup' ? 'Create your account' : 'Welcome back') : 'Welcome'}
          </h2>
          <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">
            {cloud
              ? 'Your family health space, synced securely across your devices.'
              : 'This copy runs on this device only. Your information stays in this browser.'}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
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

          <p className="mt-8 border-t border-line pt-4 text-[0.7rem] leading-relaxed text-muted">
            By continuing you understand that Metavallo provides health information, not medical advice, diagnosis or
            treatment. In an emergency, contact local emergency services.
          </p>
        </div>
      </section>
    </div>
  )
}
