import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  ClipboardList,
  FileText,
  FlaskConical,
  HeartPulse,
  Pill,
  Plus,
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Syringe,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Badge, Button, Card, EmptyState, Input, PageHeader } from '../../components/ui'
import { UploadSheet } from '../../components/UploadSheet'
import { CATEGORY_LABELS } from '../../lib/labels'
import { formatDate } from '../../lib/utils'
import type { RecordCategory } from '../../lib/types'

const CATEGORY_ICONS = {
  lab: FlaskConical,
  imaging: ScanLine,
  prescription: Pill,
  hospital: Building2,
  note: Stethoscope,
  diagnosis: ClipboardList,
  allergy: ShieldAlert,
  vaccination: Syringe,
  procedure: HeartPulse,
  other: FileText,
} as const

type Filter = 'all' | RecordCategory

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'lab', label: 'Lab results' },
  { value: 'imaging', label: 'Imaging' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'hospital', label: 'Hospital' },
  { value: 'note', label: 'Notes' },
  { value: 'allergy', label: 'Allergies' },
  { value: 'vaccination', label: 'Vaccinations' },
  { value: 'other', label: 'Other' },
]

export function HealthScreen() {
  const { active, activeData } = useApp()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const records = useMemo(() => {
    const explained = new Set(activeData.interpretations.map((i) => i.record_id))
    return [...activeData.records]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .filter((record) => (filter === 'all' ? true : record.category === filter))
      .filter((record) => {
        const q = query.trim().toLowerCase()
        if (!q) return true
        return (
          record.title.toLowerCase().includes(q) ||
          (record.notes ?? '').toLowerCase().includes(q) ||
          CATEGORY_LABELS[record.category].toLowerCase().includes(q)
        )
      })
      .map((record) => ({ record, explained: explained.has(record.id) }))
  }, [activeData.records, activeData.interpretations, filter, query])

  return (
    <div>
      <PageHeader
        title="My Health"
        subtitle={active ? `Records, results and history for ${active.name}.` : 'Your medical records and results.'}
        action={
          <Button onClick={() => setUploadOpen(true)} icon={<Plus size={16} />}>
            Add record
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <Link
          to="/health/trends"
          className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <HeartPulse size={18} className="text-brand-600" aria-hidden="true" />
          <span className="text-[0.78rem] font-semibold leading-tight text-ink">Trends</span>
        </Link>
        <Link
          to="/health/compare"
          className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <ScanLine size={18} className="text-brand-600" aria-hidden="true" />
          <span className="text-[0.78rem] font-semibold leading-tight text-ink">Compare reports</span>
        </Link>
        <Link
          to="/health/prep"
          className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
        >
          <ClipboardList size={18} className="text-brand-600" aria-hidden="true" />
          <span className="text-[0.78rem] font-semibold leading-tight text-ink">Doctor prep</span>
        </Link>
      </div>

      <div className="relative mb-3">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search records, notes or types…"
          aria-label="Search records"
          className="pl-10"
        />
      </div>

      <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            onClick={() => setFilter(option.value)}
            aria-pressed={filter === option.value}
            className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-[0.76rem] font-semibold transition-colors ${
              filter === option.value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-line bg-white text-muted hover:border-brand-200 hover:text-brand-700'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {records.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={activeData.records.length === 0 ? 'No records yet' : 'Nothing matches that search'}
          body={
            activeData.records.length === 0
              ? 'Upload a lab result, prescription, hospital letter or photo of a paper report. Metavallo keeps the original safe and can explain it.'
              : 'Try a different word, or clear the filters.'
          }
          action={
            activeData.records.length === 0 ? (
              <Button size="sm" onClick={() => setUploadOpen(true)} icon={<Plus size={15} />}>
                Add your first record
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-2">
          {records.map(({ record, explained }) => {
            const Icon = CATEGORY_ICONS[record.category] ?? FileText
            return (
              <li key={record.id}>
                <Link
                  to={`/health/${record.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.88rem] font-semibold text-ink">{record.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.72rem] text-muted">
                      <span>{CATEGORY_LABELS[record.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(record.created_at)}</span>
                    </span>
                  </span>
                  {explained ? (
                    <Badge tone="green" className="shrink-0">
                      <Sparkles size={10} aria-hidden="true" /> Explained
                    </Badge>
                  ) : (
                    <ArrowRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-6 text-center text-[0.7rem] leading-relaxed text-muted">
        Original documents are never replaced by AI explanations.
      </p>

      <UploadSheet open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  )
}
