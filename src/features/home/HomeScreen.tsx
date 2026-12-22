import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  CircleAlert,
  FilePlus2,
  HeartPulse,
  MessageCircle,
  Pill,
  Sparkles,
  Syringe,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, Badge, Button, Card, EmptyState, Progress } from '../../components/ui'
import { UploadSheet } from '../../components/UploadSheet'
import { LineChart } from '../../components/Chart'
import { ageLabel, daysUntil, formatDate, formatTime, nowISO, relativeDay, todayISO } from '../../lib/utils'
import { effectiveVaccineStatus } from '../../lib/vaccineSchedule'
import type { DoseLog, Medication } from '../../lib/types'

function SectionTitle({ children, to, label }: { children: React.ReactNode; to?: string; label?: string }) {
  return (
    <div className="mb-2.5 mt-7 flex items-end justify-between gap-3">
      <h2 className="text-[1.02rem] font-semibold text-ink">{children}</h2>
      {to && (
        <Link to={to} className="inline-flex items-center gap-1 text-[0.78rem] font-semibold text-brand-700 hover:underline">
          {label ?? 'See all'} <ArrowRight size={13} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

export function HomeScreen() {
  const { active, profiles, activeData, setActive, add, update, toast } = useApp()
  const [uploadOpen, setUploadOpen] = useState(false)
  const today = todayISO()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = active?.name.split(' ')[0] ?? 'there'

  const todaysDoses = useMemo(() => {
    return activeData.medications
      .filter((m) => m.active)
      .flatMap((med) =>
        med.times.map((time) => ({
          med,
          time,
          log: activeData.doseLogs.find(
            (log) => log.medication_id === med.id && log.scheduled_for.startsWith(`${today}T${time}`),
          ),
        })),
      )
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 4)
  }, [activeData.medications, activeData.doseLogs, today])

  const dueReminders = [...activeData.reminders]
    .filter((r) => !r.done)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .slice(0, 3)

  const dueVaccines = activeData.vaccinations
    .map((vaccination) => ({ ...vaccination, status: effectiveVaccineStatus(vaccination) }))
    .filter((v) => v.status === 'overdue' || v.status === 'due')
    .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))
    .slice(0, 2)

  const latestInterpretation = [...activeData.interpretations].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  const latestRecord = latestInterpretation
    ? activeData.records.find((r) => r.id === latestInterpretation.record_id)
    : undefined

  const bpPoints = activeData.measurements
    .filter((m) => m.kind === 'Blood pressure')
    .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
    .slice(-6)
    .map((m) => ({ label: formatDate(m.recorded_at), value: m.value, secondary: m.secondary }))

  const takenToday = todaysDoses.filter((d) => d.log?.status === 'taken').length

  const takeDose = async (med: Medication, time: string, log?: DoseLog) => {
    try {
      if (log) {
        await update('dose_logs', log.id, { status: 'taken', taken_at: nowISO() })
      } else {
        await add('dose_logs', {
          medication_id: med.id,
          health_profile_id: med.health_profile_id,
          scheduled_for: `${today}T${time}:00`,
          status: 'taken',
          taken_at: nowISO(),
        })
      }
      toast('Dose marked as taken.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save that dose.', 'error')
    }
  }

  return (
    <div>
      <header className="mb-5">
        <p className="text-[0.78rem] font-medium text-muted">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="mt-0.5 text-[1.75rem] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[2rem]">
          {greeting}, {firstName}
        </h1>
        <p className="mt-1 text-[0.88rem] text-muted">Here is what matters today.</p>
      </header>

      {/* Today */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <CalendarDays size={17} className="text-brand-600" aria-hidden="true" />
            <h2 className="text-[0.95rem] font-semibold text-ink">Today</h2>
          </div>
          {todaysDoses.length > 0 && (
            <span className="text-[0.75rem] font-medium text-muted tabular">
              {takenToday}/{todaysDoses.length} doses
            </span>
          )}
        </div>

        <div className="divide-y divide-line">
          {todaysDoses.length === 0 && dueReminders.length === 0 && dueVaccines.length === 0 && (
            <div className="px-5 py-6 text-center">
              <p className="text-[0.88rem] font-medium text-ink">Nothing is due today.</p>
              <p className="mt-0.5 text-[0.78rem] text-muted">A quiet day. Your records are safe and up to date.</p>
            </div>
          )}

          {todaysDoses.map(({ med, time, log }) => {
            const taken = log?.status === 'taken'
            const late = !taken && time < new Date().toTimeString().slice(0, 5)
            return (
              <div key={`${med.id}-${time}`} className="flex items-center gap-3 px-5 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Pill size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.86rem] font-semibold text-ink">
                    {med.name} <span className="font-normal text-muted">· {med.dosage}</span>
                  </p>
                  <p className="text-[0.73rem] text-muted">
                    {formatTime(time)} {late && !taken ? '· due' : ''} {taken ? '· taken' : ''}
                  </p>
                </div>
                {taken ? (
                  <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-brand-600" aria-label="Taken">
                    <Check size={15} />
                  </span>
                ) : (
                  <Button size="sm" variant={late ? 'primary' : 'secondary'} onClick={() => takeDose(med, time, log)}>
                    Take
                  </Button>
                )}
              </div>
            )
          })}

          {dueVaccines.map((vaccine) => (
            <Link key={vaccine.id} to="/care" className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-50/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn">
                <Syringe size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.86rem] font-semibold text-ink">
                  {vaccine.name} {vaccine.dose_label ? <span className="font-normal text-muted">· {vaccine.dose_label}</span> : null}
                </p>
                <p className="text-[0.73rem] text-muted">
                  {vaccine.status === 'overdue' ? 'Overdue' : 'Due'} · {formatDate(vaccine.due_at)}
                </p>
              </div>
              <ArrowRight size={15} className="text-muted" aria-hidden="true" />
            </Link>
          ))}

          {dueReminders.map((reminder) => (
            <div key={reminder.id} className="flex items-center gap-3 px-5 py-3">
              <button
                onClick={() => void update('reminders', reminder.id, { done: true })}
                aria-label={`Mark "${reminder.title}" as done`}
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-brand-300 text-transparent transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-600"
              >
                <Check size={13} aria-hidden="true" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.86rem] font-medium text-ink">{reminder.title}</p>
                <p className="text-[0.73rem] text-muted">
                  {relativeDay(reminder.due_at)}
                  {daysUntil(reminder.due_at) !== null && daysUntil(reminder.due_at)! < 0 ? ' · overdue' : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick actions */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          onClick={() => setUploadOpen(true)}
          className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-left transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <FilePlus2 size={18} className="shrink-0 text-brand-600" aria-hidden="true" />
          <span className="text-[0.8rem] font-semibold text-ink">Add record</span>
        </button>
        <Link
          to="/companion"
          className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <MessageCircle size={18} className="shrink-0 text-brand-600" aria-hidden="true" />
          <span className="text-[0.8rem] font-semibold text-ink">Ask AI</span>
        </Link>
        <Link
          to="/care"
          className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <Pill size={18} className="shrink-0 text-brand-600" aria-hidden="true" />
          <span className="text-[0.8rem] font-semibold text-ink">Medicines</span>
        </Link>
        <Link
          to="/family"
          className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <Users size={18} className="shrink-0 text-brand-600" aria-hidden="true" />
          <span className="text-[0.8rem] font-semibold text-ink">Family</span>
        </Link>
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-6">
        <section>
          <SectionTitle to="/health" label="All records">
            Latest report
          </SectionTitle>
          {latestInterpretation && latestRecord ? (
            <Link to={`/health/${latestRecord.id}`}>
              <Card className="p-5 transition-colors hover:border-brand-200">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="green">
                    <Sparkles size={11} aria-hidden="true" /> Explained
                  </Badge>
                  <span className="text-[0.72rem] text-muted">{formatDate(latestRecord.created_at)}</span>
                </div>
                <h3 className="mt-2.5 text-[1rem] font-semibold text-ink">{latestRecord.title}</h3>
                <p className="mt-1 line-clamp-3 text-[0.82rem] leading-relaxed text-muted">{latestInterpretation.summary}</p>
                {latestInterpretation.flags.length > 0 && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-warn">
                    <CircleAlert size={13} aria-hidden="true" /> {latestInterpretation.flags.length} thing
                    {latestInterpretation.flags.length === 1 ? '' : 's'} to follow up
                  </p>
                )}
              </Card>
            </Link>
          ) : (
            <EmptyState
              icon={HeartPulse}
              title="No reports yet"
              body="Add a medical report and Metavallo will explain it in plain language."
              action={
                <Button size="sm" onClick={() => setUploadOpen(true)} icon={<FilePlus2 size={15} />}>
                  Add a record
                </Button>
              }
            />
          )}
        </section>

        <section>
          <SectionTitle to="/health/trends" label="View trends">
            Health snapshot
          </SectionTitle>
          <Card className="p-5">
            {bpPoints.length > 0 ? (
              <LineChart
                points={bpPoints}
                unit="mmHg"
                primaryLabel="Blood pressure"
                secondaryLabel="Diastolic"
              />
            ) : (
              <div className="py-4 text-center">
                <Activity size={22} className="mx-auto text-brand-300" aria-hidden="true" />
                <p className="mt-2 text-[0.85rem] font-medium text-ink">No measurements yet</p>
                <p className="mt-0.5 text-[0.76rem] text-muted">Track blood pressure, sugar or weight over time.</p>
                <Link to="/health/trends" className="mt-3 inline-block text-[0.8rem] font-semibold text-brand-700 hover:underline">
                  Add a measurement
                </Link>
              </div>
            )}
            {activeData.medications.filter((m) => m.active).length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-1.5 flex items-center justify-between text-[0.75rem]">
                  <span className="font-medium text-ink">Medication adherence</span>
                  <span className="text-muted">
                    {activeData.doseLogs.filter((d) => d.status === 'taken').length} doses taken
                  </span>
                </div>
                <Progress
                  value={
                    activeData.doseLogs.length
                      ? (activeData.doseLogs.filter((d) => d.status === 'taken').length / activeData.doseLogs.length) * 100
                      : 0
                  }
                  label="Medication adherence"
                />
              </div>
            )}
          </Card>
        </section>
      </div>

      <SectionTitle to="/family" label="Manage">
        Your family
      </SectionTitle>
      <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible">
        {profiles.map((profile) => {
          const isActive = profile.id === active?.id
          return (
            <button
              key={profile.id}
              onClick={() => setActive(profile.id)}
              aria-pressed={isActive}
              className={`flex w-[9.5rem] shrink-0 cursor-pointer flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-colors ${
                isActive ? 'border-brand-300 bg-brand-50' : 'border-line bg-white hover:border-brand-200'
              }`}
            >
              <Avatar name={profile.name} color={profile.color} size={34} />
              <span className="min-w-0">
                <span className="block truncate text-[0.82rem] font-semibold text-ink">{profile.name}</span>
                <span className="block text-[0.7rem] text-muted">
                  {profile.kind === 'self' ? 'You' : profile.relationship ?? profile.kind}
                  {profile.date_of_birth ? ` · ${ageLabel(profile.date_of_birth)}` : ''}
                </span>
              </span>
            </button>
          )
        })}
        <Link
          to="/family"
          className="flex w-[7.5rem] shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line bg-white/60 p-3 text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Users size={15} aria-hidden="true" />
          </span>
          <span className="text-[0.72rem] font-semibold">Add someone</span>
        </Link>
      </div>

      <p className="mt-8 text-center text-[0.7rem] leading-relaxed text-muted">
        Metavallo explains health information. It does not diagnose conditions or replace a doctor.
      </p>

      <UploadSheet open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  )
}
