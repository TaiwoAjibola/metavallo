import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, Badge, Button, Card, Field, Input, PageHeader, Select, Sheet } from '../../components/ui'
import { PROFILE_KIND_LABELS } from '../../lib/labels'
import { ageLabel } from '../../lib/utils'
import { effectiveVaccineStatus } from '../../lib/vaccineSchedule'
import type { HealthProfile, ProfileKind } from '../../lib/types'

const COLORS = ['#1F7049', '#1D5C8F', '#B45309', '#7A4E7E', '#0F766E', '#9A3412']

function AddProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session, add, toast } = useApp()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<ProfileKind>('child')
  const [relationship, setRelationship] = useState('')
  const [dob, setDob] = useState('')
  const [sex, setSex] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!session || !name.trim()) {
      setError('A name is needed.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await add<HealthProfile>('health_profiles', {
        owner_id: session.accountId,
        name: name.trim(),
        kind,
        relationship: relationship.trim() || undefined,
        date_of_birth: dob || undefined,
        sex: sex || undefined,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })
      toast('Family profile added.', 'success')
      onClose()
      setName('')
      setRelationship('')
      setDob('')
      setSex('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add this profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a family member"
      description="They get their own private health space."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving}>Add profile</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name" htmlFor="fam-name">
          <Input id="fam-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zuri Okafor" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="They are my…" htmlFor="fam-kind">
            <Select id="fam-kind" value={kind} onChange={(e) => setKind(e.target.value as ProfileKind)}>
              <option value="child">Child</option>
              <option value="spouse">Spouse or partner</option>
              <option value="parent">Parent</option>
              <option value="dependant">Dependant</option>
              <option value="self">Myself</option>
            </Select>
          </Field>
          <Field label="Relationship label (optional)" htmlFor="fam-relationship">
            <Input id="fam-relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Daughter" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date of birth (optional)" htmlFor="fam-dob" hint="Used for age-based guidance.">
            <Input id="fam-dob" type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} />
          </Field>
          <Field label="Sex (optional)" htmlFor="fam-sex">
            <Select id="fam-sex" value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}

export function FamilyScreen() {
  const { profiles, active, setActive, data } = useApp()
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div>
      <PageHeader
        title="Family"
        subtitle="Separate, private health spaces for the people you care for."
        action={
          <Button onClick={() => setAddOpen(true)} icon={<Plus size={16} />}>
            Add person
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {profiles.map((profile) => {
          const isActive = profile.id === active?.id
          const meds = data.medications.filter((m) => m.health_profile_id === profile.id && m.active).length
          const vaccines = data.vaccinations.filter(
            (v) => v.health_profile_id === profile.id && (effectiveVaccineStatus(v) === 'due' || effectiveVaccineStatus(v) === 'overdue'),
          ).length
          const reminders = data.reminders.filter((r) => r.health_profile_id === profile.id && !r.done).length
          return (
            <Card key={profile.id} className={isActive ? 'border-brand-300 p-4 ring-1 ring-brand-200' : 'p-4'}>
              <div className="flex items-start gap-3">
                <Avatar name={profile.name} color={profile.color} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.95rem] font-semibold text-ink">{profile.name}</p>
                  <p className="text-[0.75rem] text-muted">
                    {profile.kind === 'self' ? 'You' : profile.relationship ?? PROFILE_KIND_LABELS[profile.kind]}
                    {profile.date_of_birth ? ` · ${ageLabel(profile.date_of_birth)}` : ''}
                  </p>
                </div>
                {isActive && <Badge tone="green">Current</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {meds > 0 && <Badge>{meds} medicine{meds === 1 ? '' : 's'}</Badge>}
                {vaccines > 0 && <Badge tone="amber">{vaccines} vaccine{vaccines === 1 ? '' : 's'} due</Badge>}
                {reminders > 0 && <Badge>{reminders} reminder{reminders === 1 ? '' : 's'}</Badge>}
                {meds + vaccines + reminders === 0 && <span className="text-[0.72rem] text-muted">All quiet</span>}
              </div>
              <div className="mt-3 flex gap-2">
                <Link to={`/family/${profile.id}`} className="flex-1">
                  <Button variant="secondary" size="sm" full>Open profile</Button>
                </Link>
                {!isActive && (
                  <Button size="sm" variant="soft" onClick={() => setActive(profile.id)}>
                    Use
                  </Button>
                )}
              </div>
            </Card>
          )
        })}

        <button
          onClick={() => setAddOpen(true)}
          className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border border-dashed border-line bg-white/50 p-4 text-muted transition-colors hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <UserPlus size={18} aria-hidden="true" />
          </span>
          <span className="text-[0.82rem] font-semibold">Add a family member</span>
        </button>
      </div>

      <Card className="mt-5 flex gap-3 p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
        <div>
          <p className="text-[0.85rem] font-semibold text-ink">Privacy by default</p>
          <p className="mt-0.5 text-[0.78rem] leading-relaxed text-muted">
            Each person has their own records, medicines and reminders. Access is consent-based and can be removed at
            any time. Children's profiles are managed by their caregiver.
          </p>
        </div>
      </Card>

      {profiles.length === 1 && (
        <Card className="mt-3 flex gap-3 p-4">
          <Users size={19} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
          <div>
            <p className="text-[0.85rem] font-semibold text-ink">Caring for someone?</p>
            <p className="mt-0.5 text-[0.78rem] leading-relaxed text-muted">
              Add a child, parent or partner. You can switch between profiles from the top of any screen.
            </p>
          </div>
        </Card>
      )}

      <AddProfileSheet open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}
