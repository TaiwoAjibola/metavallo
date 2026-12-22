import { useMemo, useState } from 'react'
import { Activity, Plus, Sparkles, TrendingUp } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Sheet,
  Spinner,
  Textarea,
} from '../../components/ui'
import { LineChart } from '../../components/Chart'
import { Markdown } from '../../components/Markdown'
import { aiChat } from '../../lib/ai'
import { trendsSummaryMessages } from '../../lib/prompts'
import { formatDate, normalizeTestName, todayISO } from '../../lib/utils'
import type { Measurement } from '../../lib/types'

const PRESETS = [
  { kind: 'Blood pressure', unit: 'mmHg', secondary: true },
  { kind: 'Blood sugar', unit: 'mmol/L', secondary: false },
  { kind: 'Weight', unit: 'kg', secondary: false },
  { kind: 'Heart rate', unit: 'bpm', secondary: false },
  { kind: 'Temperature', unit: '°C', secondary: false },
  { kind: 'Other', unit: '', secondary: false },
]

export function TrendsScreen() {
  const { active, activeData, add, toast } = useApp()
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState(PRESETS[0].kind)
  const [customKind, setCustomKind] = useState('')
  const [customUnit, setCustomUnit] = useState('')
  const [value, setValue] = useState('')
  const [secondary, setSecondary] = useState('')
  const [date, setDate] = useState(todayISO())
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [summary, setSummary] = useState('')
  const [summaryBusy, setSummaryBusy] = useState(false)

  const groups = useMemo(() => {
    const map = new Map<string, Measurement[]>()
    const sorted = [...activeData.measurements].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
    for (const measurement of sorted) {
      map.set(measurement.kind, [...(map.get(measurement.kind) ?? []), measurement])
    }
    return [...map.entries()]
  }, [activeData.measurements])

  const recurring = useMemo(() => {
    const map = new Map<string, { name: string; abnormal: number; total: number }>()
    for (const interpretation of activeData.interpretations) {
      const seen = new Set<string>()
      for (const test of interpretation.tests) {
        const key = normalizeTestName(test.name)
        if (!key || seen.has(key)) continue
        seen.add(key)
        const entry = map.get(key) ?? { name: test.name, abnormal: 0, total: 0 }
        entry.total += 1
        if (test.status === 'high' || test.status === 'low') entry.abnormal += 1
        map.set(key, entry)
      }
    }
    return [...map.values()].filter((entry) => entry.abnormal >= 2)
  }, [activeData.interpretations])

  const selectedPreset = PRESETS.find((p) => p.kind === preset) ?? PRESETS[0]
  const isBp = preset === 'Blood pressure'

  const save = async () => {
    if (!active) return
    const finalKind = preset === 'Other' ? customKind.trim() : preset
    const finalUnit = preset === 'Other' ? customUnit.trim() : selectedPreset.unit
    const numeric = Number.parseFloat(value)
    if (!finalKind) return setError('Give the measurement a name.')
    if (!Number.isFinite(numeric)) return setError('Enter a valid number.')
    if (isBp && !Number.isFinite(Number.parseFloat(secondary))) return setError('Enter both the top and bottom blood pressure numbers.')
    setSaving(true)
    setError('')
    try {
      await add('measurements', {
        health_profile_id: active.id,
        kind: finalKind,
        value: numeric,
        secondary: isBp ? Number.parseFloat(secondary) : undefined,
        unit: finalUnit,
        recorded_at: `${date}T12:00:00`,
        notes: notes.trim() || undefined,
      })
      toast('Reading saved.', 'success')
      setOpen(false)
      setValue('')
      setSecondary('')
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this reading.')
    } finally {
      setSaving(false)
    }
  }

  const askSummary = async () => {
    if (!active) return
    setSummaryBusy(true)
    try {
      const measurements = [...activeData.measurements]
        .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
        .slice(-40)
        .map((m) => ({ kind: m.kind, value: m.value, secondary: m.secondary, unit: m.unit, recorded_at: m.recorded_at }))
      setSummary(
        await aiChat(
          trendsSummaryMessages({
            profile: active,
            measurements,
            recurringFlags: recurring.map((entry) => `${entry.name} was outside the range in ${entry.abnormal} of ${entry.total} reports`),
          }),
        ),
      )
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The AI could not summarise your trends.', 'error')
    } finally {
      setSummaryBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        back="/health"
        title="Health trends"
        subtitle={`Measurements and patterns for ${active?.name ?? 'this profile'}, over time.`}
        action={
          <Button onClick={() => setOpen(true)} icon={<Plus size={16} />}>
            Add reading
          </Button>
        }
      />

      {groups.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No measurements yet"
          body="Record blood pressure, blood sugar, weight or anything you want to follow. Metavallo turns them into simple charts and can spot patterns."
          action={
            <Button size="sm" onClick={() => setOpen(true)} icon={<Plus size={15} />}>
              Add your first reading
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {groups.map(([kind, rows]) => (
              <Card key={kind} className="p-4">
                <LineChart
                  points={rows.map((m) => ({ label: formatDate(m.recorded_at), value: m.value, secondary: m.secondary }))}
                  unit={rows[0]?.unit}
                  primaryLabel={kind}
                  secondaryLabel={rows.some((m) => m.secondary !== undefined) ? 'Bottom number' : undefined}
                />
                <p className="mt-1 text-[0.72rem] text-muted">
                  {rows.length} reading{rows.length === 1 ? '' : 's'} · last {formatDate(rows[rows.length - 1]?.recorded_at)}
                </p>
              </Card>
            ))}
          </div>

          <Card className="mt-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink">
                  <Sparkles size={15} className="text-brand-600" aria-hidden="true" /> Summarise my trends
                </h2>
                <p className="mt-0.5 text-[0.78rem] text-muted">A plain-language look at your patterns. It never diagnoses.</p>
              </div>
              <Button size="sm" variant="secondary" onClick={askSummary} loading={summaryBusy}>
                {summary ? 'Summarise again' : 'Summarise'}
              </Button>
            </div>
            {summaryBusy && !summary && (
              <div className="mt-3 flex items-center gap-2 text-[0.82rem] text-muted">
                <Spinner /> Looking at your numbers…
              </div>
            )}
            {summary && <Markdown text={summary} className="mt-3 text-[0.86rem]" />}
          </Card>
        </>
      )}

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink">
          <TrendingUp size={15} className="text-brand-600" aria-hidden="true" /> Recurring findings
        </h2>
        {recurring.length === 0 ? (
          <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted">
            Nothing has been outside the range more than once. That is a good sign, or there may not be enough explained
            reports yet.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {recurring.map((entry) => (
              <li key={entry.name} className="flex items-center justify-between gap-3 text-[0.84rem]">
                <span className="font-medium text-ink">{entry.name}</span>
                <Badge tone="amber">
                  Outside range {entry.abnormal} of {entry.total} times
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {recurring.length > 0 && (
          <p className="mt-3 text-[0.72rem] leading-relaxed text-muted">
            Repeating findings are worth mentioning at your next appointment. They are not a diagnosis on their own.
          </p>
        )}
      </Card>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add a measurement"
        description="Saved to this family profile. You can add one any time."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              Save reading
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="What are you measuring?" htmlFor="measure-kind">
            <Select
              id="measure-kind"
              value={preset}
              onChange={(event) => {
                setPreset(event.target.value)
                setSecondary('')
              }}
            >
              {PRESETS.map((option) => (
                <option key={option.kind} value={option.kind}>
                  {option.kind}
                </option>
              ))}
            </Select>
          </Field>
          {preset === 'Other' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="measure-custom-kind">
                <Input id="measure-custom-kind" value={customKind} onChange={(e) => setCustomKind(e.target.value)} placeholder="e.g. Peak flow" />
              </Field>
              <Field label="Unit" htmlFor="measure-custom-unit">
                <Input id="measure-custom-unit" value={customUnit} onChange={(e) => setCustomUnit(e.target.value)} placeholder="e.g. L/min" />
              </Field>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Field label={isBp ? 'Top number (systolic)' : 'Value'} htmlFor="measure-value">
              <Input id="measure-value" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={isBp ? 'e.g. 120' : 'e.g. 5.4'} />
            </Field>
            {isBp ? (
              <Field label="Bottom number (diastolic)" htmlFor="measure-secondary">
                <Input id="measure-secondary" inputMode="decimal" value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="e.g. 80" />
              </Field>
            ) : (
              <Field label="Date" htmlFor="measure-date">
                <Input id="measure-date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
              </Field>
            )}
          </div>
          {isBp && (
            <Field label="Date" htmlFor="measure-date-bp">
              <Input id="measure-date-bp" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
            </Field>
          )}
          <Field label="Notes (optional)" htmlFor="measure-notes">
            <Textarea id="measure-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Taken in the morning before food." />
          </Field>
          {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
        </div>
      </Sheet>

      <p className="mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
        Home readings are useful but can be less accurate than clinic measurements. Bring them to your appointment.
      </p>
    </div>
  )
}
