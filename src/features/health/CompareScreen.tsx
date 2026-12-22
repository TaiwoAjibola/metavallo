import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, Minus, ScanLine, Sparkles, TriangleAlert } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Badge, Button, Card, EmptyState, PageHeader, Select, Spinner } from '../../components/ui'
import { Markdown } from '../../components/Markdown'
import { aiChat } from '../../lib/ai'
import { compareSummaryMessages } from '../../lib/prompts'
import { TEST_STATUS_LABELS } from '../../lib/labels'
import { formatDate, normalizeTestName } from '../../lib/utils'
import type { Interpretation, LabTest } from '../../lib/types'

function numeric(value: string): number | null {
  const n = Number.parseFloat(value.replace(/[^0-9.+-]/g, ''))
  return Number.isFinite(n) ? n : null
}

function unitKey(unit?: string): string {
  return (unit ?? '').toLowerCase().replace(/\s+/g, '')
}

function sharedTestCount(a: Interpretation, b: Interpretation): number {
  const names = new Set(a.tests.map((test) => normalizeTestName(test.name)))
  return b.tests.filter((test) => names.has(normalizeTestName(test.name))).length
}

export function CompareScreen() {
  const { active, activeData, toast } = useApp()
  const [params] = useSearchParams()
  const explained = useMemo(
    () =>
      activeData.interpretations
        .map((interpretation) => ({
          interpretation,
          record: activeData.records.find((record) => record.id === interpretation.record_id),
        }))
        .filter((entry) => entry.record)
        .sort((a, b) => b.interpretation.created_at.localeCompare(a.interpretation.created_at)),
    [activeData.interpretations, activeData.records],
  )

  const fromQuery = params.get('record')
  const initialPair = (() => {
    if (explained.length === 0) return { current: undefined, previous: undefined }
    const preferred = explained.find((entry) => entry.record?.id === fromQuery)
    let best: { current: (typeof explained)[number]; previous: (typeof explained)[number] } | undefined
    let bestScore = -Infinity
    for (const a of explained) {
      for (const b of explained) {
        if (a.interpretation.id === b.interpretation.id) continue
        const score =
          sharedTestCount(a.interpretation, b.interpretation) +
          (preferred && a.interpretation.id === preferred.interpretation.id ? 100 : 0)
        if (score > bestScore) {
          bestScore = score
          best = { current: a, previous: b }
        }
      }
    }
    return { current: best?.current, previous: best?.previous }
  })()
  const [currentId, setCurrentId] = useState(initialPair.current?.interpretation.id ?? '')
  const [previousId, setPreviousId] = useState(initialPair.previous?.interpretation.id ?? '')
  const [summary, setSummary] = useState('')
  const [summaryBusy, setSummaryBusy] = useState(false)

  const current = explained.find((entry) => entry.interpretation.id === currentId) ?? explained[0]
  const previous =
    explained.find((entry) => entry.interpretation.id === previousId && entry.interpretation.id !== current?.interpretation.id) ??
    explained.find((entry) => entry.interpretation.id !== current?.interpretation.id)

  const rows = useMemo(() => {
    if (!current || !previous) return []
    const previousMap = new Map(previous.interpretation.tests.map((test) => [normalizeTestName(test.name), test]))
    return current.interpretation.tests.map((test) => ({
      current: test,
      previous: previousMap.get(normalizeTestName(test.name)),
    }))
  }, [current, previous])

  const matched = rows.filter((row) => row.previous)

  const askSummary = async () => {
    if (!active || !current || !previous) return
    setSummaryBusy(true)
    try {
      const changes = matched.map((row) => ({ name: row.current.name, previous: row.previous as LabTest, current: row.current }))
      setSummary(await aiChat(compareSummaryMessages({ profile: active, changes })))
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The AI could not summarise the comparison.', 'error')
    } finally {
      setSummaryBusy(false)
    }
  }

  if (explained.length < 2) {
    return (
      <div>
        <PageHeader back="/health" title="Compare reports" subtitle="See what changed between two documents." />
        <EmptyState
          icon={ScanLine}
          title="You need two explained reports to compare"
          body="Add and explain another lab report for this family profile, then come back here. Metavallo matches tests by name and shows what changed."
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        back="/health"
        title="Compare reports"
        subtitle={`How ${active?.name.split(' ')[0] ?? 'your'}’s results changed between two documents.`}
      />

      <Card className="p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[0.78rem] font-semibold text-ink">
            Earlier report
            <Select className="mt-1.5" value={previous?.interpretation.id ?? ''} onChange={(e) => setPreviousId(e.target.value)}>
              {explained.map((entry) => (
                <option key={entry.interpretation.id} value={entry.interpretation.id} disabled={entry.interpretation.id === current?.interpretation.id}>
                  {entry.record?.title} · {formatDate(entry.interpretation.created_at)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-[0.78rem] font-semibold text-ink">
            Latest report
            <Select className="mt-1.5" value={current?.interpretation.id ?? ''} onChange={(e) => setCurrentId(e.target.value)}>
              {explained.map((entry) => (
                <option key={entry.interpretation.id} value={entry.interpretation.id} disabled={entry.interpretation.id === previous?.interpretation.id}>
                  {entry.record?.title} · {formatDate(entry.interpretation.created_at)}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </Card>

      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="text-[1.02rem] font-semibold text-ink">What changed</h2>
        <span className="text-[0.75rem] text-muted">
          {matched.length} matching test{matched.length === 1 ? '' : 's'}
        </span>
      </div>

      {matched.length === 0 ? (
        <EmptyState
          className="mt-2"
          icon={ScanLine}
          title="No matching tests"
          body="These two reports do not share test names, so there is nothing reliable to compare. Try another pair."
        />
      ) : (
        <ul className="mt-2 space-y-2">
          {matched.map((row) => {
            const prev = row.previous as LabTest
            const curr = row.current
            const unitsMatch = unitKey(prev.unit) === unitKey(curr.unit)
            const a = numeric(prev.value)
            const b = numeric(curr.value)
            const diff = unitsMatch && a !== null && b !== null ? b - a : null
            const DirectionIcon = diff === null ? Minus : diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus
            return (
              <li key={curr.name} className="rounded-2xl border border-line bg-white px-4 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[0.88rem] font-semibold text-ink">{curr.name}</span>
                  {diff !== null && diff !== 0 && (
                    <Badge tone={curr.status === 'normal' ? 'green' : 'amber'}>
                      <DirectionIcon size={11} aria-hidden="true" />
                      {diff > 0 ? '+' : ''}
                      {Number(diff.toFixed(2))} {curr.unit}
                    </Badge>
                  )}
                  {!unitsMatch && <Badge tone="amber"><TriangleAlert size={10} aria-hidden="true" /> Units differ</Badge>}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[0.8rem]">
                  <div className="rounded-xl bg-paper px-3 py-2">
                    <p className="text-[0.68rem] uppercase tracking-wide text-muted">Before · {formatDate(previous?.interpretation.created_at)}</p>
                    <p className="mt-0.5 font-semibold text-ink tabular">
                      {prev.value} <span className="text-[0.72rem] font-normal text-muted">{prev.unit}</span>
                    </p>
                    <p className="text-[0.7rem] text-muted">{TEST_STATUS_LABELS[prev.status]}</p>
                  </div>
                  <div className="rounded-xl bg-brand-50 px-3 py-2">
                    <p className="text-[0.68rem] uppercase tracking-wide text-brand-700">Now · {formatDate(current?.interpretation.created_at)}</p>
                    <p className="mt-0.5 font-semibold text-ink tabular">
                      {curr.value} <span className="text-[0.72rem] font-normal text-muted">{curr.unit}</span>
                    </p>
                    <p className="text-[0.7rem] text-muted">{TEST_STATUS_LABELS[curr.status]}</p>
                  </div>
                </div>
                {!unitsMatch && (
                  <p className="mt-2 text-[0.72rem] leading-relaxed text-warn">
                    The units are different, so the numbers may not be directly comparable. Ask your clinician to interpret the change.
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Card className="mt-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink">
              <Sparkles size={15} className="text-brand-600" aria-hidden="true" /> Plain-language summary
            </h2>
            <p className="mt-0.5 text-[0.78rem] text-muted">A short explanation of the changes, without jumping to conclusions.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={askSummary} loading={summaryBusy} disabled={matched.length === 0}>
            {summary ? 'Explain again' : 'Explain changes'}
          </Button>
        </div>
        {summaryBusy && !summary && (
          <div className="mt-4 flex items-center gap-2 text-[0.82rem] text-muted">
            <Spinner /> Reading the changes…
          </div>
        )}
        {summary && <Markdown text={summary} className="mt-3 text-[0.86rem]" />}
      </Card>

      <p className="mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
        Comparisons are informational. Changes can be affected by different laboratories, units and timing.
      </p>
    </div>
  )
}
