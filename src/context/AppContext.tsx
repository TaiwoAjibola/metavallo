import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { backend, isDemoMode, resetDemoData, setBackendDemo, type Backend, type Session, type Table } from '../lib/backend'
import { seedSampleFamily } from '../lib/seed'
import type {
  Appointment,
  Caregiver,
  ChatMessage,
  DoseLog,
  HealthProfile,
  Interpretation,
  MedicalRecord,
  Medication,
  Measurement,
  Reminder,
  Toast,
  Vaccination,
} from '../lib/types'
import { uid } from '../lib/utils'

interface Collections {
  records: MedicalRecord[]
  interpretations: Interpretation[]
  chat: ChatMessage[]
  medications: Medication[]
  doseLogs: DoseLog[]
  vaccinations: Vaccination[]
  measurements: Measurement[]
  reminders: Reminder[]
  appointments: Appointment[]
  caregivers: Caregiver[]
}

const emptyCollections: Collections = {
  records: [],
  interpretations: [],
  chat: [],
  medications: [],
  doseLogs: [],
  vaccinations: [],
  measurements: [],
  reminders: [],
  appointments: [],
  caregivers: [],
}

interface Prefs {
  largeText: boolean
  voice: boolean
}

interface AppContextValue {
  ready: boolean
  loading: boolean
  session: Session | null
  profiles: HealthProfile[]
  active: HealthProfile | null
  activeId: string | null
  setActive: (id: string) => void
  data: Collections
  activeData: Collections
  backend: Backend
  demoMode: boolean
  enterDemo: () => Promise<void>
  exitDemo: () => Promise<void>
  refresh: () => Promise<void>
  add: <T>(table: Table, row: Record<string, unknown>) => Promise<T>
  update: <T>(table: Table, id: string, patch: Record<string, unknown>) => Promise<T>
  remove: (table: Table, id: string) => Promise<void>
  prefs: Prefs
  setPref: (key: keyof Prefs, value: boolean) => void
  toasts: Toast[]
  toast: (message: string, tone?: Toast['tone']) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function readStoredPref(key: string): boolean {
  try {
    return localStorage.getItem(`mv.pref.${key}`) === '1'
  } catch {
    return false
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  // Start as loading: a session restored from storage must not be mistaken for
  // an empty account before the first refresh finishes.
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [demoMode, setDemoMode] = useState(() => isDemoMode())
  const [profiles, setProfiles] = useState<HealthProfile[]>([])
  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('mv.activeProfile')
    } catch {
      return null
    }
  })
  const [data, setData] = useState<Collections>(emptyCollections)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    largeText: readStoredPref('largeText'),
    voice: readStoredPref('voice'),
  }))

  const toast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = uid()
    setToasts((current) => [...current, { id, message, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id))
    }, 4500)
  }, [])

  const setPref = useCallback((key: keyof Prefs, value: boolean) => {
    setPrefs((current) => ({ ...current, [key]: value }))
    try {
      localStorage.setItem(`mv.pref.${key}`, value ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.text = prefs.largeText ? 'large' : 'normal'
  }, [prefs.largeText])

  useEffect(() => {
    let mounted = true
    backend.auth
      .getSession()
      .then((current) => {
        if (!mounted) return
        setSession(current)
        setReady(true)
      })
      .catch(() => setReady(true))
    const unsubscribe = backend.auth.subscribe((current) => setSession(current))
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [demoMode])

  const enterDemo = useCallback(async () => {
    await resetDemoData()
    setBackendDemo(true)
    const result = await backend.auth.signUp({ name: 'Sample' })
    if (!result.session) throw new Error('Could not start the sample view.')
    await seedSampleFamily(result.session.accountId)
    setActiveId(null)
    setSession(result.session)
    setDemoMode(true)
    setReady(true)
    toast('Exploring with sample data. Nothing is saved to your account.', 'success')
  }, [toast])

  const exitDemo = useCallback(async () => {
    await resetDemoData()
    setBackendDemo(false)
    setDemoMode(false)
    setSession(null)
    setProfiles([])
    setData(emptyCollections)
    setActiveId(null)
    setReady(true)
  }, [])

  const setActive = useCallback((id: string) => {
    setActiveId(id)
    try {
      localStorage.setItem('mv.activeProfile', id)
    } catch {
      /* ignore */
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!session) {
      setProfiles([])
      setData(emptyCollections)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const nextProfiles = await backend.list<HealthProfile>(
        'health_profiles',
        { owner_id: session.accountId },
        { order: 'created_at', ascending: true },
      )
      setProfiles(nextProfiles)

      const current = nextProfiles.find((p) => p.id === activeId) ?? nextProfiles[0] ?? null
      if (current && current.id !== activeId) {
        setActive(current.id)
        return
      }

      const profileId = current?.id
      const noRows = <T,>() => Promise.resolve([] as T[])
      const [records, interpretations, chat, medications, doseLogs, vaccinations, measurements, reminders, appointments, caregivers] =
        await Promise.all([
          profileId ? backend.list<MedicalRecord>('records', { health_profile_id: profileId }) : noRows<MedicalRecord>(),
          profileId ? backend.list<Interpretation>('interpretations', { health_profile_id: profileId }) : noRows<Interpretation>(),
          profileId
            ? backend.list<ChatMessage>('chat_messages', { health_profile_id: profileId }, { order: 'created_at', ascending: true })
            : noRows<ChatMessage>(),
          backend.list<Medication>('medications'),
          backend.list<DoseLog>('dose_logs'),
          backend.list<Vaccination>('vaccinations'),
          profileId ? backend.list<Measurement>('measurements', { health_profile_id: profileId }) : noRows<Measurement>(),
          backend.list<Reminder>('reminders'),
          backend.list<Appointment>('appointments'),
          profileId ? backend.list<Caregiver>('caregivers', { health_profile_id: profileId }) : noRows<Caregiver>(),
        ])
      setData({ records, interpretations, chat, medications, doseLogs, vaccinations, measurements, reminders, appointments, caregivers })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load your health information.', 'error')
    } finally {
      setLoading(false)
    }
  }, [session, activeId, setActive, toast])

  useEffect(() => {
    // Wait for the session to be restored before deciding the account is empty.
    if (!ready) return
    void refresh()
  }, [ready, refresh])

  const add = useCallback(
    async <T,>(table: Table, row: Record<string, unknown>) => {
      const created = await backend.insert<T>(table, row)
      await refresh()
      return created
    },
    [refresh],
  )

  const update = useCallback(
    async <T,>(table: Table, id: string, patch: Record<string, unknown>) => {
      const updated = await backend.update<T>(table, id, patch)
      await refresh()
      return updated
    },
    [refresh],
  )

  const remove = useCallback(
    async (table: Table, id: string) => {
      await backend.remove(table, id)
      await refresh()
    },
    [refresh],
  )

  const active = useMemo(
    () => profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null,
    [profiles, activeId],
  )

  const activeData = useMemo<Collections>(() => {
    const id = active?.id
    const forActive = <T extends { health_profile_id: string }>(rows: T[]) => rows.filter((row) => row.health_profile_id === id)
    return {
      records: data.records,
      interpretations: data.interpretations,
      chat: data.chat,
      measurements: data.measurements,
      caregivers: data.caregivers,
      medications: forActive(data.medications),
      doseLogs: forActive(data.doseLogs),
      vaccinations: forActive(data.vaccinations),
      reminders: forActive(data.reminders),
      appointments: forActive(data.appointments),
    }
  }, [data, active?.id])

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      loading,
      session,
      profiles,
      active,
      activeId: active?.id ?? null,
      setActive,
      data,
      activeData,
      backend,
      demoMode,
      enterDemo,
      exitDemo,
      refresh,
      add,
      update,
      remove,
      prefs,
      setPref,
      toasts,
      toast,
    }),
    [ready, loading, session, profiles, active, setActive, data, activeData, demoMode, enterDemo, exitDemo, refresh, add, update, remove, prefs, setPref, toasts, toast],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
