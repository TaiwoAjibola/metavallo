import { useEffect, useState } from 'react'
import {
  Accessibility,
  Cloud,
  Database,
  Download,
  HardDrive,
  Info,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, Badge, Button, Card, PageHeader } from '../../components/ui'
import { TABLES } from '../../lib/backend'
import { resetLocalData } from '../../lib/backend'
import { download, todayISO } from '../../lib/utils'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
        checked ? 'bg-brand-600' : 'bg-line'
      }`}
    >
      <span
        className={`absolute top-0.5 size-6 rounded-full bg-white shadow-sm transition-all duration-200 ${
          checked ? 'left-[1.375rem]' : 'left-0.5'
        }`}
      />
    </button>
  )
}

function SettingRow({
  icon,
  title,
  description,
  control,
}: {
  icon: React.ReactNode
  title: string
  description: string
  control: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-3.5">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.86rem] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[0.76rem] leading-relaxed text-muted">{description}</p>
      </div>
      <div className="shrink-0 self-center">{control}</div>
    </div>
  )
}

export function SettingsScreen() {
  const { session, prefs, setPref, backend, profiles, toast, demoMode, exitDemo } = useApp()
  const [exporting, setExporting] = useState(false)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    const choice = await installEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setInstallEvent(null)
  }

  const exportData = async () => {
    setExporting(true)
    try {
      const payload: Record<string, unknown> = {
        app: 'metavallo',
        exported_at: new Date().toISOString(),
        mode: backend.mode,
      }
      for (const table of TABLES) {
        payload[table] = table === 'health_profiles' ? profiles : await backend.list(table)
      }
      download(`metavallo-export-${todayISO()}.json`, JSON.stringify(payload, null, 2), 'application/json')
      toast('Your data was exported as a JSON file.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not export your data.', 'error')
    } finally {
      setExporting(false)
    }
  }

  const reset = async () => {
    if (!window.confirm('Delete all Metavallo data stored on this device? This cannot be undone.')) return
    if (demoMode) {
      await exitDemo()
      return
    }
    await backend.auth.signOut()
    await resetLocalData()
    window.location.href = '/'
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your account, accessibility and privacy." />

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <Avatar name={session?.name ?? 'You'} color="#1F7049" size={46} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.98rem] font-semibold text-ink">{session?.name ?? 'You'}</p>
            <p className="truncate text-[0.76rem] text-muted">{session?.email ?? 'On this device'}</p>
          </div>
          <Badge tone={backend.mode === 'cloud' ? 'green' : 'neutral'}>
            {backend.mode === 'cloud' ? <><Cloud size={11} aria-hidden="true" /> Cloud</> : <><HardDrive size={11} aria-hidden="true" /> On device</>}
          </Badge>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => void (demoMode ? exitDemo() : backend.auth.signOut())}
          icon={<LogOut size={15} />}
        >
          {demoMode ? 'Exit demo' : 'Sign out'}
        </Button>
      </Card>

      <Card className="mt-4 px-5 py-1">
        <div className="flex items-center gap-2 border-b border-line py-3">
          <Accessibility size={16} className="text-brand-600" aria-hidden="true" />
          <h2 className="text-[0.92rem] font-semibold text-ink">Comfort & accessibility</h2>
        </div>
        <div className="divide-y divide-line">
          <SettingRow
            icon={<Accessibility size={17} aria-hidden="true" />}
            title="Larger text"
            description="Makes everything easier to read, across the whole app."
            control={<Toggle checked={prefs.largeText} onChange={(value) => setPref('largeText', value)} label="Larger text" />}
          />
          <SettingRow
            icon={<Volume2 size={17} aria-hidden="true" />}
            title="Voice"
            description="Speak your questions and read AI answers aloud. Depends on your browser."
            control={<Toggle checked={prefs.voice} onChange={(value) => setPref('voice', value)} label="Voice" />}
          />
        </div>
      </Card>

      <Card className="mt-4 px-5 py-1">
        <div className="flex items-center gap-2 border-b border-line py-3">
          <Smartphone size={16} className="text-brand-600" aria-hidden="true" />
          <h2 className="text-[0.92rem] font-semibold text-ink">Install Metavallo</h2>
        </div>
        <div className="py-3.5">
          {installed ? (
            <p className="text-[0.82rem] text-muted">Metavallo is installed on this device.</p>
          ) : installEvent ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.82rem] text-muted">Keep it on your home screen, like an app.</p>
              <Button size="sm" onClick={install}>Install app</Button>
            </div>
          ) : (
            <p className="text-[0.8rem] leading-relaxed text-muted">
              Open your browser menu and choose <strong className="text-ink">Add to Home Screen</strong> or{' '}
              <strong className="text-ink">Install app</strong>. On iPhone, use Share → Add to Home Screen.
            </p>
          )}
        </div>
      </Card>

      <Card className="mt-4 px-5 py-1">
        <div className="flex items-center gap-2 border-b border-line py-3">
          <Database size={16} className="text-brand-600" aria-hidden="true" />
          <h2 className="text-[0.92rem] font-semibold text-ink">Your data</h2>
        </div>
        <div className="divide-y divide-line">
          <SettingRow
            icon={<Download size={17} aria-hidden="true" />}
            title="Export my data"
            description="Download everything recorded in Metavallo as a JSON file."
            control={<Button size="sm" variant="secondary" onClick={exportData} loading={exporting}>Export</Button>}
          />
          {backend.mode === 'local' && (
            <SettingRow
              icon={<Trash2 size={17} aria-hidden="true" />}
              title="Delete data on this device"
              description="Removes your records, files and account from this browser."
              control={<Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={reset}>Delete</Button>}
            />
          )}
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-[0.92rem] font-semibold text-ink">
          <ShieldCheck size={16} className="text-brand-600" aria-hidden="true" /> Privacy & safety
        </h2>
        <ul className="mt-2 space-y-2 text-[0.78rem] leading-relaxed text-muted">
          <li>
            <strong className="text-ink">Where your data lives.</strong>{' '}
            {backend.mode === 'cloud'
              ? 'Records are stored in your Supabase project, protected by row-level security. Files live in private storage.'
              : 'This copy stores everything in this browser on this device. Nothing leaves the device except document text you choose to send to the AI.'}
          </li>
          <li>
            <strong className="text-ink">AI use.</strong> Only document text and the context you provide are sent for an
            explanation. The AI key stays on the server, never in the browser.
          </li>
          <li>
            <strong className="text-ink">Not a doctor.</strong> Metavallo explains information and helps you stay
            organised. It does not diagnose, prescribe or change treatment. In an emergency, contact local emergency
            services.
          </li>
        </ul>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-[0.92rem] font-semibold text-ink">
          <Info size={16} className="text-brand-600" aria-hidden="true" /> About
        </h2>
        <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
          Metavallo is a family health companion: understand your results, keep your records, and stay on top of
          medicines and vaccinations. Built for low-data, real-life care.
        </p>
        <p className="mt-2 text-[0.7rem] text-muted">Version 0.1.0 · PWA</p>
      </Card>

      <p className="mt-6 text-center text-[0.7rem] leading-relaxed text-muted">
        Made for families. Your health information belongs to you.
      </p>
    </div>
  )
}
