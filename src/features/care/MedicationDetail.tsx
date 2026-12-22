import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  BellPlus,
  CalendarPlus,
  Check,
  Clock,
  Pause,
  Pencil,
  Pill,
  Play,
  ShieldCheck,
  Trash2,
  UserRound,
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
  KeyValue,
  PageHeader,
  Progress,
  Sheet,
  Textarea,
} from '../../components/ui'
import { buildIcs, dateAtTime } from '../../lib/ics'
import { daysUntil, download, formatDate, formatTime, nowISO, todayISO } from '../../lib/utils'
import type { DoseLog, DoseStatus } from '../../lib/types'

export function MedicationDetail() {
  const { medicationId } = useParams()
  const navigate = useNavigate()
  const { active, activeData, add, update, remove, toast } = useApp()
  const medication = activeData.medications.find((m) => m.id === medicationId)

  const [editOpen, setEditOpen] = useState(false)
  const [dosage, setDosage] = useState('')
  const [times, setTimes] = useState<string[]>(['08:00'])
  const [refill, setRefill] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyTime, setBusyTime] = useState('')

  if (!medication) {
    return (
      <EmptyState
        icon={Pill}
        title="Medicine not found"
        body="It may have been deleted, or it belongs to another family profile."
        action={
          <Link to="/care">
            <Button variant="secondary" size="sm">Back to Care</Button>
          </Link>
        }
      />
    )
  }

  const today = todayISO()
  const todaysDoses = medication.times.map((time) => ({
    time,
    log: activeData.doseLogs.find(
      (log) => log.medication_id === medication.id && log.scheduled_for.startsWith(`${today}T${time}`),
    ),
  }))
  const logs = activeData.doseLogs.filter((log) => log.medication_id === medication.id)
  const counted = logs.filter((log) => log.status !== 'skipped')
  const adherence = counted.length ? Math.round((counted.filter((log) => log.status === 'taken').length / counted.length) * 100) : 0
  const refillDays = daysUntil(medication.refill_at)

  const openEdit = () => {
    setDosage(medication.dosage)
    setTimes(medication.times.length ? medication.times : ['08:00'])
    setRefill(medication.refill_at ?? '')
    setNotes(medication.notes ?? '')
    setEditOpen(true)
  }

  const logDose = async (time: string, log: DoseLog | undefined, status: DoseStatus) => {
    setBusyTime(time)
    try {
      if (log) {
        await update('dose_logs', log.id, { status, taken_at: status === 'taken' ? nowISO() : undefined })
      } else {
        await add('dose_logs', {
          medication_id: medication.id,
          health_profile_id: medication.health_profile_id,
          scheduled_for: `${today}T${time}:00`,
          status,
          taken_at: status === 'taken' ? nowISO() : undefined,
        })
      }
      toast(status === 'taken' ? 'Dose marked as taken.' : 'Dose updated.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the dose.', 'error')
    } finally {
      setBusyTime('')
    }
  }

  const saveEdit = async () => {
    setSaving(true)
    try {
      await update('medications', medication.id, {
        dosage: dosage.trim(),
        times,
        refill_at: refill || undefined,
        notes: notes.trim() || undefined,
      })
      toast('Medicine updated.', 'success')
      setEditOpen(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the medicine.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const addToCalendar = () => {
    const events = medication.times.map((time, index) => ({
      uid: `${medication.id}-${index}`,
      title: `Medicine: ${medication.name}`,
      start: dateAtTime(today, time),
      durationMinutes: 10,
      rrule: 'FREQ=DAILY;COUNT=30',
      description: `${medication.dosage}${medication.notes ? `\n${medication.notes}` : ''}`,
    }))
    download(
      `metavallo-${medication.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-times.ics`,
      buildIcs(events),
      'text/calendar;charset=utf-8',
    )
    toast('Calendar file downloaded with the next 30 days of doses.', 'success')
  }

  const addRefillReminder = async () => {
    if (!medication.refill_at) return
    try {
      await add('reminders', {
        health_profile_id: medication.health_profile_id,
        kind: 'medication',
        title: `Refill ${medication.name}`,
        due_at: medication.refill_at,
        done: false,
      })
      toast('Refill reminder added.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not add the reminder.', 'error')
    }
  }

  const toggleActive = async () => {
    try {
      await update('medications', medication.id, { active: !medication.active })
      toast(medication.active ? 'Medicine marked as stopped.' : 'Medicine resumed.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the medicine.', 'error')
    }
  }

  const deleteMedication = async () => {
    if (!window.confirm(`Delete ${medication.name} and its dose history? This cannot be undone.`)) return
    try {
      for (const log of logs) await remove('dose_logs', log.id)
      await remove('medications', medication.id)
      toast('Medicine deleted.', 'success')
      navigate('/care')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete the medicine.', 'error')
    }
  }

  return (
    <div>
      <PageHeader
        back="/care"
        title={medication.name}
        subtitle={`${medication.dosage}${medication.purpose ? ` · ${medication.purpose}` : ''}`}
        action={
          <IconButton label="Edit medicine" onClick={openEdit}>
            <Pencil size={17} />
          </IconButton>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={medication.active ? 'green' : 'neutral'}>{medication.active ? 'Active' : 'Stopped'}</Badge>
        {refillDays !== null && (
          <Badge tone={refillDays <= 7 ? 'amber' : 'neutral'}>
            Refill {refillDays < 0 ? 'overdue' : refillDays === 0 ? 'today' : `in ${refillDays} day${refillDays === 1 ? '' : 's'}`}
          </Badge>
        )}
        <span className="text-[0.72rem] text-muted">Times: {medication.times.map(formatTime).join(', ')}</span>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink">
            <Clock size={16} className="text-brand-600" aria-hidden="true" /> Today's doses
          </h2>
        </div>
        <ul className="divide-y divide-line">
          {todaysDoses.map(({ time, log }) => (
            <li key={time} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="w-16 text-[0.86rem] font-semibold text-ink tabular">{formatTime(time)}</span>
              <span className="flex-1 text-[0.78rem] text-muted">
                {log ? (log.status === 'taken' ? 'Taken' : log.status === 'missed' ? 'Missed' : 'Skipped') : 'Not logged yet'}
              </span>
              {log?.status === 'taken' ? (
                <Badge tone="green"><Check size={11} aria-hidden="true" /> Taken</Badge>
              ) : (
                <div className="flex gap-1.5">
                  <Button size="sm" onClick={() => logDose(time, log, 'taken')} loading={busyTime === time}>
                    Taken
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => logDose(time, log, 'skipped')} disabled={busyTime === time}>
                    Skip
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[0.95rem] font-semibold text-ink">Details</h2>
        <dl className="mt-2 divide-y divide-line">
          <KeyValue label="Dosage">{medication.dosage}</KeyValue>
          {medication.purpose && <KeyValue label="For">{medication.purpose}</KeyValue>}
          <KeyValue label="Schedule">{medication.schedule.join(', ') || 'Daily'}</KeyValue>
          <KeyValue label="Started">{formatDate(medication.start_date, 'long')}</KeyValue>
          {medication.refill_at && <KeyValue label="Refill by">{formatDate(medication.refill_at, 'long')}</KeyValue>}
          {medication.notes && <KeyValue label="Notes">{medication.notes}</KeyValue>}
        </dl>
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[0.95rem] font-semibold text-ink">Adherence</h2>
          <span className="text-[0.78rem] text-muted">
            {counted.filter((log) => log.status === 'taken').length} of {counted.length || 0} doses
          </span>
        </div>
        <Progress value={adherence} className="mt-2" label="Adherence" tone={adherence >= 70 ? 'green' : 'amber'} />
        <p className="mt-1 text-[0.72rem] text-muted">{counted.length ? `${adherence}% of logged doses taken` : 'No doses logged yet'}</p>
        {logs.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {[...logs]
              .sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for))
              .slice(0, 8)
              .map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-[0.78rem]">
                  <span className="text-muted">{formatDate(log.scheduled_for, 'day')} · {formatTime(log.scheduled_for.slice(11, 16))}</span>
                  <Badge tone={log.status === 'taken' ? 'green' : log.status === 'missed' ? 'red' : 'neutral'} className="capitalize">
                    {log.status}
                  </Badge>
                </li>
              ))}
          </ul>
        )}
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink">
          <ShieldCheck size={16} className="text-brand-600" aria-hidden="true" /> Who can help
        </h2>
        {activeData.caregivers.length === 0 ? (
          <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted">
            No caregivers have access to this profile. Family access is consent-based and can be added or removed at
            any time.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {activeData.caregivers.map((caregiver) => (
              <li key={caregiver.id} className="flex items-center gap-2 text-[0.82rem]">
                <UserRound size={15} className="text-brand-500" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-ink">{caregiver.email}</span>
                <Badge tone={caregiver.status === 'active' ? 'green' : 'neutral'} className="capitalize">
                  {caregiver.role}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <Link
          to={`/family/${medication.health_profile_id}`}
          className="mt-2 inline-block text-[0.8rem] font-semibold text-brand-700 hover:underline"
        >
          Manage family access
        </Link>
      </Card>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={addToCalendar} icon={<CalendarPlus size={16} />}>
          Add dose times to calendar
        </Button>
        <Button variant="secondary" onClick={addRefillReminder} disabled={!medication.refill_at} icon={<BellPlus size={16} />}>
          Remind me to refill
        </Button>
        <Button variant="secondary" onClick={toggleActive} icon={medication.active ? <Pause size={16} /> : <Play size={16} />}>
          {medication.active ? 'Mark as stopped' : 'Resume medicine'}
        </Button>
        <Button variant="ghost" className="text-danger hover:bg-danger-soft" onClick={deleteMedication} icon={<Trash2 size={16} />}>
          Delete medicine
        </Button>
      </div>

      <p className="mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
        Never change a dose on your own. Metavallo records what you already take; it does not prescribe.
      </p>

      <Sheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${medication.name}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={saveEdit} loading={saving}>Save changes</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Dosage" htmlFor="edit-dosage">
            <Input id="edit-dosage" value={dosage} onChange={(e) => setDosage(e.target.value)} />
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
                    <IconButton label="Remove time" onClick={() => setTimes(times.filter((_, i) => i !== index))}>
                      <X size={15} />
                    </IconButton>
                  )}
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => setTimes([...times, '20:00'])}>
                Add another time
              </Button>
            </div>
          </Field>
          <Field label="Refill date (optional)" htmlFor="edit-refill">
            <Input id="edit-refill" type="date" value={refill} onChange={(e) => setRefill(e.target.value)} />
          </Field>
          <Field label="Notes (optional)" htmlFor="edit-notes">
            <Textarea id="edit-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Sheet>
    </div>
  )
}
