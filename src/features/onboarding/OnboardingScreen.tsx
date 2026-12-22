import { useState } from 'react'
import { Baby, HeartHandshake, Plus, Sparkles, UserRound } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Logo } from '../../components/Logo'
import { Button, Card, Field, Input, Select } from '../../components/ui'
import { seedSampleFamily, SAMPLE_NOTE } from '../../lib/seed'
import type { HealthProfile, ProfileKind } from '../../lib/types'

const COLORS = ['#1F7049', '#1D5C8F', '#B45309', '#7A4E7E', '#0F766E']
const RELATIONSHIPS: { value: ProfileKind; label: string }[] = [
  { value: 'self', label: 'Myself' },
  { value: 'child', label: 'My child' },
  { value: 'spouse', label: 'My spouse or partner' },
  { value: 'parent', label: 'My parent' },
  { value: 'dependant', label: 'Another dependant' },
]

export function OnboardingScreen() {
  const { session, add, refresh, setActive, toast } = useApp()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<ProfileKind>('self')
  const [dob, setDob] = useState('')
  const [sex, setSex] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const createProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!session || !name.trim()) return
    setBusy(true)
    setError('')
    try {
      const created = await add<HealthProfile>('health_profiles', {
        owner_id: session.accountId,
        name: name.trim(),
        kind,
        date_of_birth: dob || undefined,
        sex: sex || undefined,
        color: COLORS[0],
      })
      setActive(created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your profile.')
    } finally {
      setBusy(false)
    }
  }

  const loadSample = async () => {
    if (!session) return
    setBusy(true)
    setError('')
    try {
      await seedSampleFamily(session.accountId)
      await refresh()
      toast('Sample family loaded. Explore freely, then delete what you do not need.', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the sample family.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh px-5 py-8 sm:px-8 md:py-12">
      <div className="mx-auto w-full max-w-lg">
        <Logo />
        <div className="mt-8">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-brand-600">Welcome to Metavallo</p>
          <h1 className="mt-2 text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
            Let's set up your family's health space
          </h1>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">
            Start with yourself. You can add children, a spouse, parents or anyone you care for afterwards.
          </p>
        </div>

        <Card className="mt-6 p-5 md:p-6">
          <form onSubmit={createProfile} className="space-y-4">
            <Field label="Your name" htmlFor="onb-name">
              <Input
                id="onb-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amara Okafor"
                autoComplete="name"
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date of birth (optional)" htmlFor="onb-dob" hint="Helps with age-based guidance.">
                <Input id="onb-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} max={new Date().toISOString().slice(0, 10)} />
              </Field>
              <Field label="Sex (optional)" htmlFor="onb-sex">
                <Select id="onb-sex" value={sex} onChange={(e) => setSex(e.target.value)}>
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
            </div>
            <Field label="This profile is for" htmlFor="onb-kind">
              <Select id="onb-kind" value={kind} onChange={(e) => setKind(e.target.value as ProfileKind)}>
                {RELATIONSHIPS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.82rem] text-danger">{error}</p>}

            <Button type="submit" full size="lg" loading={busy} icon={!busy ? <UserRound size={17} /> : undefined}>
              Create my profile
            </Button>
          </form>
        </Card>

        <div className="my-5 flex items-center gap-3 text-[0.72rem] font-medium uppercase tracking-wider text-muted">
          <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
        </div>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Baby size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[0.95rem] font-semibold text-ink">Just looking around?</h2>
              <p className="mt-0.5 text-[0.8rem] leading-relaxed text-muted">
                Load a sample family with records, medicines and vaccinations so you can explore every feature.
              </p>
              <p className="mt-1 text-[0.7rem] text-muted">{SAMPLE_NOTE}</p>
            </div>
          </div>
          <Button variant="secondary" full className="mt-4" onClick={loadSample} loading={busy} icon={<Sparkles size={16} />}>
            Explore with sample data
          </Button>
        </Card>

        <p className="mt-6 flex items-start gap-2 text-[0.72rem] leading-relaxed text-muted">
          <HeartHandshake size={15} className="mt-0.5 shrink-0 text-brand-500" aria-hidden="true" />
          Family profiles are separate. You decide who can help manage each person's care, and can remove access at any
          time.
        </p>
      </div>
    </div>
  )
}
