import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  Download,
  FileUp,
  Pill,
  Plus,
  Sparkles,
  Syringe,
  Trash2,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  PageHeader,
  Progress,
  Segmented,
  Select,
  Sheet,
  Textarea,
} from '../../components/ui'
import { UploadSheet } from '../../components/UploadSheet'
import { buildIcs, dateAtTime } from '../../lib/ics'
import { scheduleForChild, SCHEDULE_NOTE, statusForDueDate, effectiveVaccineStatus } from '../../lib/vaccineSchedule'
import { daysUntil, download, formatDate, formatTime, todayISO } from '../../lib/utils'
import type { Appointment, Medication, Reminder, ReminderKind, Vaccination } from '../../lib/types'

type CareTab = 'medicines' | 'vaccines' | 'visits' | 'reminders'

/* ------------------------------ Medication form ----------------------------- */

function MedicationForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { active, add, toast } = useApp()
  const [name, setName] = useState('')
  const [purpose, setPurpose] = useState('')
  const [dosage, setDosage] = useState('')
  const [times, setTimes] = useState<string[]>(['08:00'])
  const [schedule, setSchedule] = useState('Daily')
  const [startDate, setStartDate] = useState(todayISO())
  const [refill, setRefill] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!active) return
    if (!name.trim() || !dosage.trim()) {
      setError('A medicine name and dosage are needed.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await add<Medication>('medications', {
        health_profile_id: active.id,
        name: name.trim(),
        purpose: purpose.trim() || undefined,
        dosage: dosage.trim(),
        schedule: [schedule],
        times,
        start_date: startDate,
        refill_at: refill || undefined,
        active: true,
        notes: notes.trim() || undefined,
      })
      toast('Medicine added.', 'success')
      onClose()
      setName('')
      setPurpose('')
      setDosage('')
      setTimes(['08:00'])
      setNotes('')
      setRefill('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add this medicine.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a medicine"
      description="Only record what has been prescribed. Metavallo never changes a dose."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving}>Save medicine</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Medicine name" htmlFor="med-name">
          <Input id="med-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amlodipine" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dosage" htmlFor="med-dosage" hint="Exactly as prescribed.">
            <Input id="med-dosage" value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="e.g. 5 mg, one tablet" />
          </Field>
          <Field label="What is it for? (optional)" htmlFor="med-purpose">
            <Input id="med-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Blood pressure" />
          </Field>
        </div>
        <Field label="How often?">
          <div className="flex flex-wrap gap-1.5">
            {['Daily', 'Twice daily', 'Weekly', 'As needed'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setSchedule(option)
                  if (option === 'Twice daily' && times.length === 1) setTimes([times[0], '20:00'])
                }}
                aria-pressed={schedule === option}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-[0.78rem] font-semibold transition-colors ${
                  schedule === option ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-muted hover:border-brand-300'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Dose times">
          <div className="space-y-2">
            {times.map((time, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  type="time"
                  value={time}
                  aria-label={`Dose time ${index + 1}`}
                  onChange={(e) => setTimes(times.map((t, i) => (i === index ? e.target.value : t)))}
                />
                {times.length > 1 && (
                  <IconButton label="Remove this time" onClick={() => setTimes(times.filter((_, i) => i !== index))}>
                    <X size={15} />
                  </IconButton>
                )}
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" onClick={() => setTimes([...times, '20:00'])} icon={<Plus size={14} />}>
              Add another time
            </Button>
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Started" htmlFor="med-start">
            <Input id="med-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="Refill reminder (optional)" htmlFor="med-refill">
            <Input id="med-refill" type="date" value={refill} onChange={(e) => setRefill(e.target.value)} />
          </Field>
        </div>
        <Field label="Notes (optional)" htmlFor="med-notes">
          <Textarea id="med-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Take after food. Prescribed by Dr. Bello." />
        </Field>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}

/* ------------------------------ Vaccination form ----------------------------- */

function VaccineForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { active, add, toast } = useApp()
  const [name, setName] = useState('')
  const [doseLabel, setDoseLabel] = useState('')
  const [dueAt, setDueAt] = useState(todayISO())
  const [given, setGiven] = useState(false)
  const [givenAt, setGivenAt] = useState(todayISO())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!active || !name.trim()) {
      setError('Give the vaccine a name.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await add<Vaccination>('vaccinations', {
        health_profile_id: active.id,
        name: name.trim(),
        dose_label: doseLabel.trim() || undefined,
        due_at: dueAt,
        administered_at: given ? givenAt : undefined,
        status: given ? 'completed' : statusForDueDate(dueAt),
        verified: false,
        source: 'Added by me',
      })
      toast('Vaccination saved.', 'success')
      onClose()
      setName('')
      setDoseLabel('')
      setGiven(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this vaccination.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a vaccination"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving}>Save</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Vaccine" htmlFor="vac-name">
          <Input id="vac-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Measles" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dose (optional)" htmlFor="vac-dose">
            <Input id="vac-dose" value={doseLabel} onChange={(e) => setDoseLabel(e.target.value)} placeholder="e.g. Dose 2" />
          </Field>
          <Field label="Due date" htmlFor="vac-due">
            <Input id="vac-due" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </Field>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[0.84rem]">
          <input type="checkbox" checked={given} onChange={(e) => setGiven(e.target.checked)} className="size-4 accent-[#1F7049]" />
          Already received
        </label>
        {given && (
          <Field label="Date received" htmlFor="vac-given">
            <Input id="vac-given" type="date" value={givenAt} max={todayISO()} onChange={(e) => setGivenAt(e.target.value)} />
          </Field>
        )}
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}

/* -------------------------------- Visit form -------------------------------- */

function VisitForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { active, add, toast } = useApp()
  const [title, setTitle] = useState('')
  const [provider, setProvider] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('10:00')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!active || !title.trim()) {
      setError('Give the visit a title.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await add<Appointment>('appointments', {
        health_profile_id: active.id,
        title: title.trim(),
        provider: provider.trim() || undefined,
        location: location.trim() || undefined,
        scheduled_at: `${date}T${time}:00`,
        notes: notes.trim() || undefined,
      })
      toast('Appointment added.', 'success')
      onClose()
      setTitle('')
      setProvider('')
      setLocation('')
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add this appointment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add an appointment"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving}>Save appointment</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="What is the visit for?" htmlFor="visit-title">
          <Input id="visit-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. General check-up" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Doctor or clinic (optional)" htmlFor="visit-provider">
            <Input id="visit-provider" value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="e.g. Dr. Bello" />
          </Field>
          <Field label="Where? (optional)" htmlFor="visit-location">
            <Input id="visit-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Lagoon Hospital, Lagos" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" htmlFor="visit-date">
            <Input id="visit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Time" htmlFor="visit-time">
            <Input id="visit-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <Field label="Notes (optional)" htmlFor="visit-notes">
          <Textarea id="visit-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What to bring, what to ask…" />
        </Field>
        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}

/* ------------------------------- Reminder form ------------------------------ */

function ReminderForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { active, add, toast } = useApp()
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<ReminderKind>('custom')
  const [dueAt, setDueAt] = useState(todayISO())
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!active || !title.trim()) return
    setSaving(true)
    try {
      await add<Reminder>('reminders', {
        health_profile_id: active.id,
        kind,
        title: title.trim(),
        due_at: dueAt,
        done: false,
      })
      toast('Reminder added.', 'success')
      onClose()
      setTitle('')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not add this reminder.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a reminder"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={!title.trim()}>Save reminder</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="What should we remember?" htmlFor="rem-title">
          <Input id="rem-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Refill blood pressure medicine" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" htmlFor="rem-kind">
            <Select id="rem-kind" value={kind} onChange={(e) => setKind(e.target.value as ReminderKind)}>
              <option value="custom">General</option>
              <option value="medication">Medicine</option>
              <option value="appointment">Appointment</option>
              <option value="vaccination">Vaccination</option>
              <option value="screening">Check-up or screening</option>
            </Select>
          </Field>
          <Field label="When?" htmlFor="rem-due">
            <Input id="rem-due" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </Field>
        </div>
      </div>
    </Sheet>
  )
}

function VaccineRow({ vaccination, onDone, onRemove }: { vaccination: Vaccination; onDone: () => void; onRemove: () => void }) {
  const tone = vaccination.status === 'completed' ? 'green' : vaccination.status === 'overdue' ? 'red' : vaccination.status === 'due' ? 'amber' : 'neutral'
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${vaccination.status === 'completed' ? 'bg-brand-50 text-brand-600' : 'bg-warn-soft text-warn'}`}>
        {vaccination.status === 'completed' ? <Check size={16} aria-hidden="true" /> : <Syringe size={16} aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.86rem] font-semibold text-ink">
          {vaccination.name} {vaccination.dose_label && <span className="font-normal text-muted">· {vaccination.dose_label}</span>}
        </p>
        <p className="text-[0.72rem] text-muted">
          {vaccination.status === 'completed'
            ? `Received ${formatDate(vaccination.administered_at)}`
            : `Due ${formatDate(vaccination.due_at)}`}
          {vaccination.source ? ` · ${vaccination.source}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Badge tone={tone} className="capitalize">{vaccination.status}</Badge>
        {vaccination.status !== 'completed' && (
          <Button size="sm" variant="secondary" onClick={onDone}>Done</Button>
        )}
        <IconButton label={`Remove ${vaccination.name}`} className="size-8 hover:bg-danger-soft hover:text-danger" onClick={onRemove}>
          <Trash2 size={14} />
        </IconButton>
      </div>
    </li>
  )
}

/* ---------------------------------- Screen ---------------------------------- */

export function CareScreen() {
  const { active, activeData, update, remove, add, toast } = useApp()
  const [tab, setTab] = useState<CareTab>('medicines')
  const [medOpen, setMedOpen] = useState(false)
  const [vaccineOpen, setVaccineOpen] = useState(false)
  const [visitOpen, setVisitOpen] = useState(false)
  const [reminderOpen, setReminderOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)

  const activeMeds = activeData.medications.filter((m) => m.active)
  const pastMeds = activeData.medications.filter((m) => !m.active)

  const vaccinations = [...activeData.vaccinations]
    .map((vaccination) => ({ ...vaccination, status: effectiveVaccineStatus(vaccination) }))
    .sort((a, b) => {
    const rank = (v: Vaccination) => (v.status === 'overdue' ? 0 : v.status === 'due' ? 1 : v.status === 'upcoming' ? 2 : 3)
    return rank(a) - rank(b) || (a.due_at ?? '').localeCompare(b.due_at ?? '')
  })
  const completedVaccines = vaccinations.filter((v) => v.status === 'completed').length
  const pendingVaccinations = vaccinations.filter((v) => v.status !== 'completed')
  const completedVaccinations = vaccinations.filter((v) => v.status === 'completed')

  const upcomingVisits = [...activeData.appointments]
    .filter((a) => new Date(a.scheduled_at) >= new Date())
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
  const pastVisits = [...activeData.appointments]
    .filter((a) => new Date(a.scheduled_at) < new Date())
    .sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at))

  const markVaccineDone = async (vaccination: Vaccination) => {
    try {
      await update('vaccinations', vaccination.id, { status: 'completed', administered_at: todayISO() })
      toast('Vaccination marked as received.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the vaccination.', 'error')
    }
  }

  const buildSchedule = async () => {
    if (!active?.date_of_birth) return
    try {
      const existing = new Set(activeData.vaccinations.map((v) => `${v.name}|${v.dose_label ?? ''}`))
      const entries = scheduleForChild(active.date_of_birth, active.sex).filter((e) => !existing.has(`${e.name}|${e.doseLabel ?? ''}`))
      if (entries.length === 0) {
        toast('The recommended schedule is already in place.', 'info')
        return
      }
      for (const entry of entries) {
        await add('vaccinations', {
          health_profile_id: active.id,
          name: entry.name,
          dose_label: entry.doseLabel,
          due_at: entry.dueAt,
          status: statusForDueDate(entry.dueAt),
          verified: false,
          source: 'Nigeria routine immunization guide',
        })
      }
      toast(`${entries.length} recommended vaccinations added.`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not build the schedule.', 'error')
    }
  }

  const downloadVaccinationRecord = () => {
    if (!active) return
    const lines = [
      '# Vaccination record',
      '',
      `**${active.name}**${active.date_of_birth ? ` · Born ${formatDate(active.date_of_birth, 'long')}` : ''}`,
      `Generated with Metavallo on ${formatDate(new Date().toISOString(), 'long')}.`,
      '',
      '| Vaccine | Dose | Due | Status | Given |',
      '| --- | --- | --- | --- | --- |',
      ...vaccinations.map(
        (v) =>
          `| ${v.name} | ${v.dose_label ?? ''} | ${v.due_at ? formatDate(v.due_at) : ''} | ${v.status} | ${v.administered_at ? formatDate(v.administered_at) : ''} |`,
      ),
      '',
      `_${SCHEDULE_NOTE}_`,
    ]
    download(`metavallo-vaccinations-${active.name.split(' ')[0].toLowerCase()}-${todayISO()}.md`, lines.join('\n'), 'text/markdown;charset=utf-8')
    toast('Vaccination record downloaded.', 'success')
  }

  const addVisitToCalendar = (appointment: Appointment) => {
    const start = new Date(appointment.scheduled_at)
    download(
      `metavallo-${appointment.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`,
      buildIcs([
        {
          uid: appointment.id,
          title: `Appointment: ${appointment.title}`,
          start,
          durationMinutes: 45,
          description: appointment.notes,
          location: appointment.location,
        },
      ]),
      'text/calendar;charset=utf-8',
    )
    toast('Calendar file downloaded. Open it to add the visit.', 'success')
  }

  return (
    <div>
      <PageHeader title="Care" subtitle={`Medicines, vaccinations, visits and reminders for ${active?.name ?? 'your family'}.`} />

      <Segmented<CareTab>
        ariaLabel="Care section"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'medicines', label: 'Medicines', icon: Pill },
          { value: 'vaccines', label: 'Vaccines', icon: Syringe },
          { value: 'visits', label: 'Visits', icon: CalendarDays },
          { value: 'reminders', label: 'Reminders', icon: Bell },
        ]}
      />

      {/* MEDICINES */}
      {tab === 'medicines' && (
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[0.8rem] text-muted">{activeMeds.length} active medicine{activeMeds.length === 1 ? '' : 's'}</p>
            <Button size="sm" onClick={() => setMedOpen(true)} icon={<Plus size={15} />}>Add medicine</Button>
          </div>
          {activeMeds.length === 0 ? (
            <EmptyState
              icon={Pill}
              title="No medicines yet"
              body="Add a prescribed medicine to get dose times, a history of what was taken, refill reminders and caregiver visibility."
              action={<Button size="sm" onClick={() => setMedOpen(true)} icon={<Plus size={15} />}>Add a medicine</Button>}
            />
          ) : (
            <ul className="space-y-2">
              {activeMeds.map((med) => {
                const logs = activeData.doseLogs.filter((log) => log.medication_id === med.id)
                const taken = logs.filter((log) => log.status === 'taken').length
                const refillDays = daysUntil(med.refill_at)
                return (
                  <li key={med.id}>
                    <Link
                      to={`/care/medication/${med.id}`}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Pill size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[0.88rem] font-semibold text-ink">{med.name}</span>
                          {refillDays !== null && refillDays <= 7 && <Badge tone="amber">Refill soon</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-[0.74rem] text-muted">
                          {med.dosage} · {med.times.map(formatTime).join(', ')}
                        </span>
                        {logs.length > 0 && (
                          <span className="mt-1.5 flex items-center gap-2">
                            <Progress value={(taken / logs.length) * 100} className="h-1.5 max-w-28" label="Adherence" />
                            <span className="text-[0.68rem] text-muted">{Math.round((taken / logs.length) * 100)}% taken</span>
                          </span>
                        )}
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}

          {pastMeds.length > 0 && (
            <details className="mt-4 rounded-2xl border border-line bg-white/70 px-4 py-3">
              <summary className="cursor-pointer text-[0.82rem] font-semibold text-muted">
                Past medicines ({pastMeds.length})
              </summary>
              <ul className="mt-2 divide-y divide-line">
                {pastMeds.map((med) => (
                  <li key={med.id} className="flex items-center justify-between gap-2 py-2 text-[0.8rem]">
                    <span className="text-ink">{med.name} · {med.dosage}</span>
                    <Link to={`/care/medication/${med.id}`} className="font-semibold text-brand-700 hover:underline">View</Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* VACCINES */}
      {tab === 'vaccines' && (
        <div className="mt-4">
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[0.92rem] font-semibold text-ink">Vaccination record</h2>
                <p className="text-[0.74rem] text-muted">
                  {completedVaccines} of {vaccinations.length} recorded vaccinations complete
                </p>
              </div>
              <Badge tone={vaccinations.some((v) => v.status === 'overdue') ? 'amber' : 'green'}>
                {vaccinations.some((v) => v.status === 'overdue') ? 'Some are overdue' : 'On track'}
              </Badge>
            </div>
            <Progress value={vaccinations.length ? (completedVaccines / vaccinations.length) * 100 : 0} className="mt-3" label="Vaccination completion" />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setUploadOpen(true)} icon={<FileUp size={14} />}>Upload card</Button>
              <Button size="sm" variant="secondary" onClick={downloadVaccinationRecord} icon={<Download size={14} />} disabled={vaccinations.length === 0}>Download record</Button>
              {active?.date_of_birth && (
                <Button size="sm" variant="soft" onClick={buildSchedule} icon={<Sparkles size={14} />}>Recommended schedule</Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setVaccineOpen(true)} icon={<Plus size={14} />}>Add vaccine</Button>
            </div>
          </Card>

          {active?.date_of_birth && (
            <p className="mt-2 px-1 text-[0.7rem] leading-relaxed text-muted">{SCHEDULE_NOTE}</p>
          )}

          {vaccinations.length === 0 ? (
            <EmptyState
              className="mt-3"
              icon={Syringe}
              title="No vaccinations recorded"
              body={
                active?.date_of_birth
                  ? 'Use the recommended schedule for this child, or upload a photo of the vaccination card.'
                  : 'Upload a vaccination card or add vaccinations one by one.'
              }
            />
          ) : (
            <>
              {pendingVaccinations.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {pendingVaccinations.map((vaccination) => (
                    <VaccineRow
                      key={vaccination.id}
                      vaccination={vaccination}
                      onDone={() => markVaccineDone(vaccination)}
                      onRemove={() => {
                        if (window.confirm(`Remove ${vaccination.name} from this record?`)) void remove('vaccinations', vaccination.id)
                      }}
                    />
                  ))}
                </ul>
              )}
              {completedVaccinations.length > 0 && (
                <details className="mt-4 rounded-2xl border border-line bg-white/70 px-4 py-3">
                  <summary className="cursor-pointer text-[0.82rem] font-semibold text-muted">
                    Completed vaccinations ({completedVaccinations.length})
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {completedVaccinations.map((vaccination) => (
                      <VaccineRow
                        key={vaccination.id}
                        vaccination={vaccination}
                        onDone={() => markVaccineDone(vaccination)}
                        onRemove={() => {
                          if (window.confirm(`Remove ${vaccination.name} from this record?`)) void remove('vaccinations', vaccination.id)
                        }}
                      />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </div>
      )}

      {/* VISITS */}
      {tab === 'visits' && (
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[0.8rem] text-muted">{upcomingVisits.length} upcoming visit{upcomingVisits.length === 1 ? '' : 's'}</p>
            <Button size="sm" onClick={() => setVisitOpen(true)} icon={<Plus size={15} />}>Add visit</Button>
          </div>
          {upcomingVisits.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No upcoming appointments" body="Add a visit to keep the date, place and notes in one spot, and to prepare a summary beforehand." />
          ) : (
            <ul className="space-y-2">
              {upcomingVisits.map((appointment) => (
                <li key={appointment.id}>
                  <Card className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-brand-50 py-1.5 text-brand-800">
                        <span className="text-[0.62rem] font-bold uppercase">{formatDate(appointment.scheduled_at).split(' ')[1]}</span>
                        <span className="font-display text-[1.15rem] font-semibold leading-none">{new Date(appointment.scheduled_at).getDate()}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.9rem] font-semibold text-ink">{appointment.title}</p>
                        <p className="text-[0.75rem] text-muted">
                          {formatDate(appointment.scheduled_at, 'long')} · {formatTime(appointment.scheduled_at.slice(11, 16))}
                        </p>
                        {(appointment.provider || appointment.location) && (
                          <p className="mt-0.5 text-[0.75rem] text-muted">
                            {[appointment.provider, appointment.location].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {appointment.notes && <p className="mt-1 text-[0.76rem] leading-relaxed text-muted">{appointment.notes}</p>}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => addVisitToCalendar(appointment)} icon={<CalendarPlus size={14} />}>Calendar</Button>
                      <Link to="/health/prep"><Button size="sm" variant="ghost">Prepare summary</Button></Link>
                      <IconButton
                        label="Delete appointment"
                        className="ml-auto size-8 hover:bg-danger-soft hover:text-danger"
                        onClick={() => {
                          if (window.confirm('Delete this appointment?')) void remove('appointments', appointment.id)
                        }}
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}

          {pastVisits.length > 0 && (
            <details className="mt-4 rounded-2xl border border-line bg-white/70 px-4 py-3">
              <summary className="cursor-pointer text-[0.82rem] font-semibold text-muted">Past visits ({pastVisits.length})</summary>
              <ul className="mt-2 divide-y divide-line">
                {pastVisits.map((appointment) => (
                  <li key={appointment.id} className="flex items-center justify-between gap-2 py-2 text-[0.8rem]">
                    <span className="min-w-0 truncate text-ink">{appointment.title} · {formatDate(appointment.scheduled_at)}</span>
                    <IconButton
                      label="Delete visit"
                      className="size-7 hover:bg-danger-soft hover:text-danger"
                      onClick={() => {
                        if (window.confirm('Delete this visit?')) void remove('appointments', appointment.id)
                      }}
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* REMINDERS */}
      {tab === 'reminders' && (
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[0.8rem] text-muted">
              {activeData.reminders.filter((r) => !r.done).length} open reminder{activeData.reminders.filter((r) => !r.done).length === 1 ? '' : 's'}
            </p>
            <Button size="sm" onClick={() => setReminderOpen(true)} icon={<Plus size={15} />}>Add reminder</Button>
          </div>
          {activeData.reminders.length === 0 ? (
            <EmptyState icon={Bell} title="No reminders" body="Keep track of check-ups, refills, screenings or anything you do not want to forget." />
          ) : (
            <ul className="space-y-2">
              {[...activeData.reminders]
                .sort((a, b) => Number(a.done) - Number(b.done) || a.due_at.localeCompare(b.due_at))
                .map((reminder) => (
                  <li key={reminder.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
                    <button
                      onClick={() => void update('reminders', reminder.id, { done: !reminder.done })}
                      aria-label={reminder.done ? `Mark "${reminder.title}" as not done` : `Mark "${reminder.title}" as done`}
                      aria-pressed={reminder.done}
                      className={`flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors ${
                        reminder.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-300 text-transparent hover:border-brand-500 hover:bg-brand-50'
                      }`}
                    >
                      <Check size={13} aria-hidden="true" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[0.86rem] font-medium ${reminder.done ? 'text-muted line-through' : 'text-ink'}`}>{reminder.title}</p>
                      <p className="text-[0.72rem] text-muted">{formatDate(reminder.due_at)} · {reminder.kind}</p>
                    </div>
                    <IconButton
                      label="Delete reminder"
                      className="size-8 hover:bg-danger-soft hover:text-danger"
                      onClick={() => void remove('reminders', reminder.id)}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </li>
                ))}
            </ul>
          )}
          <p className="mt-3 px-1 text-[0.7rem] leading-relaxed text-muted">
            Reminders show inside Metavallo. To get alerts on your phone, add medicine times or appointments to your
            calendar, or install Metavallo and open it regularly.
          </p>
        </div>
      )}

      <MedicationForm open={medOpen} onClose={() => setMedOpen(false)} />
      <VaccineForm open={vaccineOpen} onClose={() => setVaccineOpen(false)} />
      <VisitForm open={visitOpen} onClose={() => setVisitOpen(false)} />
      <ReminderForm open={reminderOpen} onClose={() => setReminderOpen(false)} />
      {uploadOpen && (
        <UploadSheet
          open
          onClose={() => setUploadOpen(false)}
          initialCategory="vaccination"
          initialTitle="Vaccination card"
        />
      )}
    </div>
  )
}
