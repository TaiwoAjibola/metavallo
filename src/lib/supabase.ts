import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * When Supabase is configured the app uses cloud auth, Postgres and private
 * storage. Without it, Metavallo runs fully local-first on the device so it can
 * be used offline and demoed without any backend.
 */
export const supabase = isSupabaseConfigured ? createClient(url!, anonKey!) : null
