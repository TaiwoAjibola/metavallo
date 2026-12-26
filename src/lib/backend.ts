import { supabase, isSupabaseConfigured } from './supabase'
import { uid } from './utils'

export type Table =
  | 'health_profiles'
  | 'records'
  | 'interpretations'
  | 'chat_messages'
  | 'medications'
  | 'dose_logs'
  | 'vaccinations'
  | 'measurements'
  | 'reminders'
  | 'appointments'
  | 'caregivers'

export const TABLES: Table[] = [
  'health_profiles',
  'records',
  'interpretations',
  'chat_messages',
  'medications',
  'dose_logs',
  'vaccinations',
  'measurements',
  'reminders',
  'appointments',
  'caregivers',
]

export interface Session {
  accountId: string
  name: string
  email?: string
}

export interface FileRef {
  path: string
  name: string
  mime: string
  size: number
}

export interface Backend {
  mode: 'local' | 'cloud'
  auth: {
    getSession(): Promise<Session | null>
    subscribe(cb: (session: Session | null) => void): () => void
    signUp(input: { name: string; email?: string; password?: string }): Promise<{ session: Session | null; message?: string }>
    signIn(input: { email?: string; password?: string; name?: string }): Promise<Session>
    signOut(): Promise<void>
  }
  list<T>(table: Table, filter?: Record<string, unknown>, opts?: { order?: string; ascending?: boolean }): Promise<T[]>
  insert<T>(table: Table, row: Record<string, unknown>): Promise<T>
  update<T>(table: Table, id: string, patch: Record<string, unknown>): Promise<T>
  remove(table: Table, id: string): Promise<void>
  upload(profileId: string, file: File): Promise<FileRef>
  fileUrl(path: string): Promise<string>
  removeFile(path: string): Promise<void>
}

/* ------------------------------------------------------------------ */
/* Local-first backend (IndexedDB for files, localStorage for records) */
/* ------------------------------------------------------------------ */

/**
 * Each local backend owns its own storage namespace, so the sample-data demo
 * can never read or overwrite a person's real local account data.
 */
function createLocalBackend(prefix: string): { backend: Backend; reset: () => Promise<void> } {
  const LS_SESSION = `${prefix}.session`
  const LS_ACCOUNT = `${prefix}.account`
  const DB_NAME = `${prefix}-files`
  const dataKey = (table: Table) => `${prefix}.data.${table}`
  const urlCache = new Map<string, string>()
  const authListeners = new Set<(session: Session | null) => void>()

  function readRows<T>(table: Table): T[] {
    try {
      const raw = localStorage.getItem(dataKey(table))
      return raw ? (JSON.parse(raw) as T[]) : []
    } catch {
      return []
    }
  }

  function writeRows<T>(table: Table, rows: T[]) {
    localStorage.setItem(dataKey(table), JSON.stringify(rows))
  }

  function openFilesDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function putFile(path: string, blob: Blob): Promise<void> {
    const db = await openFilesDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite')
      tx.objectStore('files').put(blob, path)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  }

  async function getFile(path: string): Promise<Blob | undefined> {
    const db = await openFilesDb()
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction('files', 'readonly')
      const req = tx.objectStore('files').get(path)
      req.onsuccess = () => resolve(req.result as Blob | undefined)
      req.onerror = () => reject(req.error)
    })
    db.close()
    return blob
  }

  function readLocalSession(): Session | null {
    try {
      const raw = localStorage.getItem(LS_SESSION)
      return raw ? (JSON.parse(raw) as Session) : null
    } catch {
      return null
    }
  }

  /** One stable local account per namespace, so profiles survive sign out. */
  function localAccount(name: string): Session {
    try {
      const raw = localStorage.getItem(LS_ACCOUNT)
      if (raw) {
        const existing = JSON.parse(raw) as Session
        if (name.trim() && name.trim() !== existing.name) {
          const updated = { ...existing, name: name.trim() }
          localStorage.setItem(LS_ACCOUNT, JSON.stringify(updated))
          return updated
        }
        return existing
      }
    } catch {
      /* fall through */
    }
    const created: Session = { accountId: uid(), name: name.trim() || 'You' }
    localStorage.setItem(LS_ACCOUNT, JSON.stringify(created))
    return created
  }

  function writeLocalSession(session: Session | null) {
    if (session) localStorage.setItem(LS_SESSION, JSON.stringify(session))
    else localStorage.removeItem(LS_SESSION)
    authListeners.forEach((listener) => listener(session))
  }

  const backend: Backend = {
    mode: 'local',
    auth: {
      async getSession() {
        return readLocalSession()
      },
      subscribe(cb) {
        authListeners.add(cb)
        return () => authListeners.delete(cb)
      },
      async signUp({ name }) {
        const session = localAccount(name)
        writeLocalSession(session)
        return { session }
      },
      async signIn({ name }) {
        const session = localAccount(name ?? '')
        writeLocalSession(session)
        return session
      },
      async signOut() {
        writeLocalSession(null)
      },
    },
    async list<T>(table: Table, filter: Record<string, unknown> = {}, opts: { order?: string; ascending?: boolean } = {}) {
      const rows = readRows<T & Record<string, unknown>>(table).filter((row) =>
        Object.entries(filter).every(([key, value]) => row[key] === value),
      )
      const order = opts.order ?? 'created_at'
      rows.sort((a, b) => {
        const av = String(a[order] ?? '')
        const bv = String(b[order] ?? '')
        return opts.ascending ? av.localeCompare(bv) : bv.localeCompare(av)
      })
      return rows as T[]
    },
    async insert<T>(table: Table, row: Record<string, unknown>) {
      const rows = readRows<Record<string, unknown>>(table)
      const created = {
        ...row,
        id: row.id ?? uid(),
        created_at: row.created_at ?? new Date().toISOString(),
      }
      rows.push(created)
      writeRows(table, rows)
      return created as T
    },
    async update<T>(table: Table, id: string, patch: Record<string, unknown>) {
      const rows = readRows<Record<string, unknown>>(table)
      const index = rows.findIndex((row) => row.id === id)
      if (index === -1) throw new Error('That item could not be found.')
      rows[index] = { ...rows[index], ...patch }
      writeRows(table, rows)
      return rows[index] as T
    },
    async remove(table: Table, id: string) {
      writeRows(
        table,
        readRows<Record<string, unknown>>(table).filter((row) => row.id !== id),
      )
    },
    async upload(profileId: string, file: File) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')
      const path = `${profileId}/${uid()}-${safeName}`
      await putFile(path, file)
      return { path, name: file.name, mime: file.type || 'application/octet-stream', size: file.size }
    },
    async fileUrl(path: string) {
      const cached = urlCache.get(path)
      if (cached) return cached
      const blob = await getFile(path)
      if (!blob) throw new Error('That file is no longer available on this device.')
      const url = URL.createObjectURL(blob)
      urlCache.set(path, url)
      return url
    },
    async removeFile(path: string) {
      const db = await openFilesDb()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('files', 'readwrite')
        tx.objectStore('files').delete(path)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
      const cached = urlCache.get(path)
      if (cached) {
        URL.revokeObjectURL(cached)
        urlCache.delete(path)
      }
    },
  }

  async function reset() {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key && (key.startsWith(`${prefix}.`) || key.startsWith('metavallo'))) keys.push(key)
    }
    keys.forEach((key) => localStorage.removeItem(key))
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    })
    urlCache.clear()
  }

  return { backend, reset }
}

const local = createLocalBackend('mv')
const demo = createLocalBackend('mv.demo')
const localBackend = local.backend
export const resetLocalData = local.reset
export const resetDemoData = demo.reset

/* ------------------------------------------------------------------ */
/* Supabase backend (auth + Postgres + private storage)                 */
/* ------------------------------------------------------------------ */

function toSession(user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null): Session | null {
  if (!user) return null
  const name = (user.user_metadata?.full_name as string | undefined) || user.email?.split('@')[0] || 'You'
  return { accountId: user.id, name, email: user.email }
}

const supabaseBackend: Backend = {
  mode: 'cloud',
  auth: {
    async getSession() {
      const { data } = await supabase!.auth.getSession()
      return toSession(data.session?.user ?? null)
    },
    subscribe(cb) {
      const { data } = supabase!.auth.onAuthStateChange((_event, session) => cb(toSession(session?.user ?? null)))
      return () => data.subscription.unsubscribe()
    },
    async signUp({ name, email, password }) {
      if (!email || !password) throw new Error('Email and password are required.')
      const { data, error } = await supabase!.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      })
      if (error) throw new Error(error.message)
      if (!data.session) {
        return { session: null, message: 'Check your email to confirm your account, then sign in.' }
      }
      return { session: toSession(data.user) }
    },
    async signIn({ email, password }) {
      if (!email || !password) throw new Error('Email and password are required.')
      const { data, error } = await supabase!.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)
      return toSession(data.user)!
    },
    async signOut() {
      await supabase!.auth.signOut()
    },
  },
  async list<T>(table: Table, filter: Record<string, unknown> = {}, opts: { order?: string; ascending?: boolean } = {}) {
    const cacheKey = `mv.cache.${table}.${JSON.stringify(filter)}.${opts.order ?? 'created_at'}.${opts.ascending ?? false}`
    try {
      let query = supabase!.from(table).select('*')
      for (const [key, value] of Object.entries(filter)) query = query.eq(key, value)
      query = query.order(opts.order ?? 'created_at', { ascending: opts.ascending ?? false })
      const { data, error } = await query
      if (error) throw new Error(error.message)
      const rows = (data ?? []) as T[]
      try {
        localStorage.setItem(cacheKey, JSON.stringify(rows))
      } catch {
        /* storage may be full; caching is best effort */
      }
      return rows
    } catch (error) {
      // Offline support: fall back to the last copy seen on this device.
      try {
        const cached = localStorage.getItem(cacheKey)
        if (cached) return JSON.parse(cached) as T[]
      } catch {
        /* ignore */
      }
      throw error
    }
  },
  async insert<T>(table: Table, row: Record<string, unknown>) {
    const { data, error } = await supabase!.from(table).insert(row).select().single()
    if (error) throw new Error(error.message)
    return data as T
  },
  async update<T>(table: Table, id: string, patch: Record<string, unknown>) {
    const { data, error } = await supabase!.from(table).update(patch).eq('id', id).select().single()
    if (error) throw new Error(error.message)
    return data as T
  },
  async remove(table: Table, id: string) {
    const { error } = await supabase!.from(table).delete().eq('id', id)
    if (error) throw new Error(error.message)
  },
  async upload(profileId: string, file: File) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')
    const path = `${profileId}/${uid()}-${safeName}`
    const { error } = await supabase!.storage.from('records').upload(path, file, {
      contentType: file.type || 'application/octet-stream',
    })
    if (error) throw new Error(error.message)
    return { path, name: file.name, mime: file.type || 'application/octet-stream', size: file.size }
  },
  async fileUrl(path: string) {
    const { data, error } = await supabase!.storage.from('records').createSignedUrl(path, 3600)
    if (error || !data?.signedUrl) throw new Error(error?.message ?? 'Could not open that file.')
    return data.signedUrl
  },
  async removeFile(path: string) {
    const { error } = await supabase!.storage.from('records').remove([path])
    if (error) throw new Error(error.message)
  },
}

const defaultBackend: Backend = isSupabaseConfigured ? supabaseBackend : localBackend
const DEMO_FLAG = 'mv.demo.active'

export function isDemoMode(): boolean {
  try {
    return localStorage.getItem(DEMO_FLAG) === '1'
  } catch {
    return false
  }
}

let activeBackend: Backend = isDemoMode() ? demo.backend : defaultBackend

/** Switches the whole app between the real backend and the isolated demo. */
export function setBackendDemo(enabled: boolean) {
  activeBackend = enabled ? demo.backend : defaultBackend
  try {
    if (enabled) localStorage.setItem(DEMO_FLAG, '1')
    else localStorage.removeItem(DEMO_FLAG)
  } catch {
    /* storage unavailable */
  }
}

/** Stable proxy so all callers (including seed.ts) follow the active backend. */
export const backend: Backend = {
  get mode() {
    return activeBackend.mode
  },
  auth: {
    getSession: () => activeBackend.auth.getSession(),
    subscribe: (cb) => activeBackend.auth.subscribe(cb),
    signUp: (input) => activeBackend.auth.signUp(input),
    signIn: (input) => activeBackend.auth.signIn(input),
    signOut: () => activeBackend.auth.signOut(),
  },
  list: (...args) => activeBackend.list(...args),
  insert: (...args) => activeBackend.insert(...args),
  update: (...args) => activeBackend.update(...args),
  remove: (...args) => activeBackend.remove(...args),
  upload: (...args) => activeBackend.upload(...args),
  fileUrl: (...args) => activeBackend.fileUrl(...args),
  removeFile: (...args) => activeBackend.removeFile(...args),
}

export const isCloud = backend.mode === 'cloud'
