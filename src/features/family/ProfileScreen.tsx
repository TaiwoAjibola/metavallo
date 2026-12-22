import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CalendarDays,
  FileText,
  HeartPulse,
  Pencil,
  Pill,
  ShieldCheck,
  Syringe,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  KeyValue,
  PageHeader,
  Select,
  Sheet,
  Spinner,
} from '../../components/ui'
import { TABLES } from '../../lib/backend'
import { PROFILE_KIND_LABELS } from '../../lib/labels'
import { ageLabel, formatDate } from '../../lib/utils'
import { effectiveVaccineStatus } from '../../lib/vaccineSchedule'
import type { Caregiver, HealthProfile, MedicalRecord, ProfileKind } from '../../lib/types'

export function ProfileScreen() {
  const { profileId } = useParams()
  const navigate = useNavigate()
  const { profiles, active, setActive, backend, refresh, update, toast, data, activeData } = useApp()
  const profile = profiles.find((p) => p.id === profileId)

  const [editOpen, setEditOpen] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<ProfileKind>('self')
  const [relationship, setRelationship] = useState('')
  const [dob, setDob] = useState('')
  const [sex, setSex] = useState('')
  const [saving, setSaving] = useState(false)

  const [caregivers, setCaregivers] = useState<Caregiver[]>([])
  const [caregiversLoading, setCaregiversLoading] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'caregiver' | 'viewer'>('caregiver')
  const [inviting, setInviting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadCaregivers = useCallback(async () => {
    if (!profileId) return
    setCaregiversLoading(true)
    try {
      setCaregivers(await backend.list<Caregiver>('caregivers', { health_profile_id: profileId }))
    } catch {
      /* ignore: shown as empty */
    } finally {
      setCaregiversLoading(false)
    }
  }, [backend, profileId])

  useEffect(() => {
    void loadCaregivers()
  }, [loadCaregivers])

  if (!profile) {
    return (
      <EmptyState
        icon={Users}
        title="Profile not found"
        body="It may have been removed."
        action={<Button variant="secondary" size="sm" onClick={() => navigate('/family')}>Back to Family</Button>}
      />
    )
  }

  const isActive = active?.id === profile.id
  const meds = data.medications.filter((m) => m.health_profile_id === profile.id && m.active).length
  const vaccinesDue = data.vaccinations.filter(
    (v) => v.health_profile_id === profile.id && (effectiveVaccineStatus(v) === 'due' || effectiveVaccineStatus(v) === 'overdue'),
  ).length
  const reminders = data.reminders.filter((r) => r.health_profile_id === profile.id && !r.done).length
  const recordsCount = isActive ? activeData.records.length : null

  const openEdit = () => {
    setName(profile.name)
    setKind(profile.kind)
    setRelationship(profile.relationship ?? '')
    setDob(profile.date_of_birth ?? '')
    setSex(profile.sex ?? '')
    setEditOpen(true)
  }

  const saveEdit = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      await update('health_profiles', profile.id, {
        name: name.trim(),
        kind,
        relationship: relationship.trim() || undefined,
        date_of_birth: dob || undefined,
        sex: sex || undefined,
      })
      toast('Profile updated.', 'success')
      setEditOpen(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const invite = async () => {
    if (!inviteEmail.trim()) return
    setInviting(true)
    try {
      await backend.insert('caregivers', {
        health_profile_id: profile.id,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        status: 'invited',
      })
      toast('Access invitation saved.', 'success')
      setInviteEmail('')
      await loadCaregivers()
      if (isActive) await refresh()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not invite this person.', 'error')
    } finally {
      setInviting(false)
    }
  }

  const removeCaregiver = async (caregiver: Caregiver) => {
    if (!window.confirm(`Remove access for ${caregiver.email}?`)) return
    try {
      await backend.remove('caregivers', caregiver.id)
      await loadCaregivers()
      if (isActive) await refresh()
      toast('Access removed.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not remove access.', 'error')
    }
  }

  const deleteProfile = async () => {
    if (!window.confirm(`Delete ${profile.name}'s profile and all their records, medicines and history? This cannot be undone.`)) return
    setDeleting(true)
    try {
      const profileRecords = await backend.list<MedicalRecord>('records', { health_profile_id: profile.id })
      for (const row of profileRecords) {
        if (row.file_path) await backend.removeFile(row.file_path).catch(() => undefined)
      }
      for (const table of TABLES.filter((t) => t !== 'health_profiles')) {
        const rows = await backend.list<{ id: string }>(table, { health_profile_id: profile.id })
        for (const row of rows) await backend.remove(table, row.id)
      }
      await backend.remove('health_profiles', profile.id)
      await refresh()
      toast('Profile deleted.', 'success')
      navigate('/family')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete this profile.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const openSection = (path: string) => {
    setActive(profile.id)
    navigate(path)
  }

  return (
    <div>
      <PageHeader
        back="/family"
        title={profile.name}
        subtitle={`${profile.kind === 'self' ? 'You' : profile.relationship ?? PROFILE_KIND_LABELS[profile.kind]}${
          profile.date_of_birth ? ` · ${ageLabel(profile.date_of_birth)}` : ''
        }`}
        action={
          <IconButton label="Edit profile" onClick={openEdit}>
            <Pencil size={17} />
          </IconButton>
        }
      />

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <Avatar name={profile.name} color={profile.color} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.05rem] font-semibold text-ink">{profile.name}</p>
            <p className="text-[0.78rem] text-muted">
              {PROFILE_KIND_LABELS[profile.kind]} · {profile.sex ? profile.sex : 'sex not set'}
            </p>
          </div>
          {isActive ? <Badge tone="green">Current profile</Badge> : <Button size="sm" variant="soft" onClick={() => setActive(profile.id)}>Use profile</Button>}
        </div>

        <dl className="mt-3 divide-y divide-line border-t border-line pt-2">
          {profile.relationship && <KeyValue label="Relationship">{profile.relationship}</KeyValue>}
          <KeyValue label="Date of birth">{profile.date_of_birth ? formatDate(profile.date_of_birth, 'long') : 'Not set'}</KeyValue>
          <KeyValue label="Records">{recordsCount === null ? 'Open profile to view' : recordsCount}</KeyValue>
          <KeyValue label="Active medicines">{meds}</KeyValue>
          <KeyValue label="Vaccines due">{vaccinesDue}</KeyValue>
          <KeyValue label="Open reminders">{reminders}</KeyValue>
        </dl>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button variant="secondary" size="sm" onClick={() => openSection('/health')} icon={<FileText size={15} />}>Records</Button>
          <Button variant="secondary" size="sm" onClick={() => openSection('/care')} icon={<Pill size={15} />}>Medicines</Button>
          <Button variant="secondary" size="sm" onClick={() => openSection('/care')} icon={<Syringe size={15} />}>Vaccines</Button>
          <Button variant="secondary" size="sm" onClick={() => openSection('/health/prep')} icon={<CalendarDays size={15} />}>Prep</Button>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-start gap-2.5">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
          <div>
            <h2 className="text-[0.95rem] font-semibold text-ink">Family access</h2>
            <p className="mt-0.5 text-[0.78rem] leading-relaxed text-muted">
              Invite someone you trust to help with {profile.name.split(' ')[0]}'s care. You stay in control and can
              remove access at any time.
            </p>
          </div>
        </div>

        <div className="mt-3">
          {caregiversLoading ? (
            <div className="flex items-center gap-2 py-2 text-[0.8rem] text-muted"><Spinner /> Loading access…</div>
          ) : caregivers.length === 0 ? (
            <p className="rounded-xl bg-paper px-3 py-2.5 text-[0.8rem] text-muted">No one else has access yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {caregivers.map((caregiver) => (
                <li key={caregiver.id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.82rem] font-medium text-ink">{caregiver.email}</span>
                    <span className="text-[0.7rem] capitalize text-muted">{caregiver.role} · {caregiver.status}</span>
                  </span>
                  <IconButton label={`Remove access for ${caregiver.email}`} className="size-8 hover:bg-danger-soft hover:text-danger" onClick={() => removeCaregiver(caregiver)}>
                    <Trash2 size={14} />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <Input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="their email address"
            aria-label="Caregiver email"
          />
          <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as 'caregiver' | 'viewer')} aria-label="Access level" className="sm:w-36">
            <option value="caregiver">Caregiver</option>
            <option value="viewer">Viewer</option>
          </Select>
          <Button onClick={invite} loading={inviting} disabled={!inviteEmail.trim()} icon={!inviting ? <UserPlus size={15} /> : undefined}>
            Invite
          </Button>
        </div>
        <p className="mt-2 text-[0.7rem] leading-relaxed text-muted">
          {backend.mode === 'cloud'
            ? 'With Supabase, access is enforced by database rules: only the owner and invited email addresses can read this profile.'
            : 'On this device, this is a record of who should have access. Connect Supabase for enforced multi-account sharing.'}
        </p>
      </Card>

      <Card className="mt-4 border-danger/20 p-5">
        <h2 className="text-[0.95rem] font-semibold text-ink">Remove this profile</h2>
        <p className="mt-0.5 text-[0.78rem] leading-relaxed text-muted">
          Deletes {profile.name.split(' ')[0]}'s records, explanations, medicines, vaccinations and history from your
          account. This cannot be undone.
        </p>
        <Button variant="danger" size="sm" className="mt-3" onClick={deleteProfile} loading={deleting} icon={!deleting ? <Trash2 size={14} /> : undefined}>
          Delete profile
        </Button>
      </Card>

      <Sheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit profile"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={saveEdit} loading={saving}>Save changes</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Name" htmlFor="edit-name">
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Profile type" htmlFor="edit-kind">
              <Select id="edit-kind" value={kind} onChange={(e) => setKind(e.target.value as ProfileKind)}>
                <option value="self">Myself</option>
                <option value="child">Child</option>
                <option value="spouse">Spouse or partner</option>
                <option value="parent">Parent</option>
                <option value="dependant">Dependant</option>
              </Select>
            </Field>
            <Field label="Relationship label" htmlFor="edit-relationship">
              <Input id="edit-relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Daughter" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date of birth" htmlFor="edit-dob">
              <Input id="edit-dob" type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} />
            </Field>
            <Field label="Sex" htmlFor="edit-sex">
              <Select id="edit-sex" value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </Select>
            </Field>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
