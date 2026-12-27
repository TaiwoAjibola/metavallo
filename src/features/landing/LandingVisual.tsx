import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  Check,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Home,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { Avatar, Badge } from '../../components/ui'
import { cn } from '../../lib/utils'

type PreviewTab = 'results' | 'care' | 'family'

const TABS: { id: PreviewTab; label: string }[] = [
  { id: 'results', label: 'Results' },
  { id: 'care', label: 'Care' },
  { id: 'family', label: 'Family' },
]

/** A live, interactive sample of the real interface — not a static mock image. */
export function LandingVisual() {
  const [tab, setTab] = useState<PreviewTab>('results')

  return (
    <div className="bezel w-full max-w-[520px]">
      <div className="bezel-inner bezel-surface overflow-hidden">
        {/* Top chrome */}
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-brand-300" aria-hidden="true" />
            <span className="size-2 rounded-full bg-brand-200" aria-hidden="true" />
            <span className="size-2 rounded-full bg-brand-100" aria-hidden="true" />
            <span className="micro-label ml-3 text-muted">Metavallo · sample view</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[0.68rem] font-semibold text-brand-700">
            <LockKeyhole size={11} aria-hidden="true" /> Private
          </span>
        </div>

        {/* Profile + pulse strip */}
        <div className="relative overflow-hidden border-b border-line bg-brand-50/60 px-5 py-4">
          <div className="landing-dots pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar name="Amara Okafor" size={40} />
              <div>
                <p className="text-[0.9rem] font-semibold text-ink">Amara Okafor</p>
                <p className="text-[0.72rem] text-muted">Today's overview</p>
              </div>
            </div>
            <svg viewBox="0 0 120 36" className="h-9 w-28 text-brand-600" fill="none" aria-hidden="true">
              <path
                d="M2 22h18l7-14 9 24 8-18 7 8h17l6-10 8 18 7-12 5 4h24"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mv-trace"
              />
            </svg>
          </div>
        </div>

        {/* Interactive tabs */}
        <div className="flex gap-1 border-b border-line px-4 pt-3" role="tablist" aria-label="Sample app views">
          {TABS.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'cursor-pointer rounded-t-xl px-3.5 py-2 text-[0.78rem] font-semibold transition-colors duration-200',
                  active ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-paper hover:text-ink',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <div key={tab} className="mv-swap min-h-[238px] px-5 py-4">
          {tab === 'results' && (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="micro-label text-muted">Full blood count · 12 Mar</p>
                  <h3 className="mt-1 text-[0.98rem] font-semibold text-ink">What this report says</h3>
                </div>
                <Badge tone="green">
                  <FileText size={11} aria-hidden="true" /> Explained
                </Badge>
              </div>
              <p className="text-[0.82rem] leading-relaxed text-muted">
                Most values sit in the expected range. Haemoglobin is slightly below the reference range — your doctor
                may want to repeat the test and check iron levels.
              </p>
              <div className="divide-y divide-line rounded-xl border border-line bg-white">
                {[
                  { name: 'Haemoglobin', value: '11.4 g/dL', flag: 'Low' },
                  { name: 'White blood cells', value: '6.2 ×10⁹/L', flag: 'In range' },
                  { name: 'Platelets', value: '248 ×10⁹/L', flag: 'In range' },
                ].map((row) => (
                  <div key={row.name} className="flex items-center justify-between px-3.5 py-2.5 text-[0.8rem]">
                    <span className="text-ink">{row.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="tabular font-semibold text-ink">{row.value}</span>
                      <span className={cn('text-[0.7rem] font-semibold', row.flag === 'Low' ? 'text-warn' : 'text-brand-600')}>
                        {row.flag}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'care' && (
            <div className="space-y-3">
              <p className="micro-label text-muted">Medicines & vaccines</p>
              <h3 className="text-[0.98rem] font-semibold text-ink">Today's care</h3>
              {[
                { title: 'Ferrous sulfate', detail: '1 tablet · after breakfast', done: true },
                { title: 'Vitamin D3', detail: '1 capsule · with lunch', done: false },
                { title: 'Zuri · 9-month vaccines', detail: 'Due in 6 days', done: false },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-full',
                      item.done ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700',
                    )}
                    aria-hidden="true"
                  >
                    {item.done ? <Check size={15} /> : <ClipboardCheck size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.84rem] font-semibold text-ink">{item.title}</p>
                    <p className="text-[0.74rem] text-muted">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'family' && (
            <div className="space-y-3">
              <p className="micro-label text-muted">Authorised profiles</p>
              <h3 className="text-[0.98rem] font-semibold text-ink">Your family, separately</h3>
              <div className="space-y-2.5">
                {[
                  { name: 'Amara Okafor', role: 'Owner', color: '#1F7049' },
                  { name: 'Tunde Okafor', role: 'Caregiver · view', color: '#1D5C8F' },
                  { name: 'Zuri Okafor', role: 'Child · 9 months', color: '#B45309' },
                ].map((person) => (
                  <div key={person.name} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5">
                    <Avatar name={person.name} color={person.color} size={34} />
                    <span className="flex-1 text-[0.84rem] font-semibold text-ink">{person.name}</span>
                    <span className="text-[0.74rem] text-muted">{person.role}</span>
                  </div>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[0.74rem] text-brand-700">
                <ShieldCheck size={14} aria-hidden="true" /> Access is granted by consent, enforced in the database.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-paper/60 px-5 py-3">
          <span className="text-[0.7rem] text-muted">Sample family · fictional data</span>
          <span className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-700">
            Private by design <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  )
}

/** Compact, distinct surface for each of the five destinations. */
export function DestinationGlyph({ id }: { id: string }) {
  switch (id) {
    case 'home':
      return <Home size={20} />
    case 'health':
      return <HeartPulse size={20} />
    case 'companion':
      return <Sparkles size={20} />
    case 'care':
      return <ClipboardCheck size={20} />
    case 'family':
      return <Users size={20} />
    default:
      return <Activity size={20} />
  }
}
