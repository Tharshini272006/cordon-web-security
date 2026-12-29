import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

const preferenceKey = "cordon-remember-session"
const authStorageKey = "cordon-auth-session"

function rememberSession() {
  try {
    return localStorage.getItem(preferenceKey) !== "false"
  } catch {
    return true
  }
}

function moveStoredSession(remember: boolean) {
  try {
    const source = remember ? sessionStorage : localStorage
    const destination = remember ? localStorage : sessionStorage
    const existing = source.getItem(authStorageKey)
    if (existing) destination.setItem(authStorageKey, existing)
    source.removeItem(authStorageKey)
    localStorage.setItem(preferenceKey, String(remember))
  } catch {
    // Supabase reports storage failures when it attempts to persist a session.
  }
}

const authStorage: Storage = {
  get length() {
    return rememberSession() ? localStorage.length : sessionStorage.length
  },
  clear() {
    localStorage.removeItem(authStorageKey)
    sessionStorage.removeItem(authStorageKey)
  },
  getItem(key) {
    return (rememberSession() ? localStorage : sessionStorage).getItem(key)
  },
  key(index) {
    return (rememberSession() ? localStorage : sessionStorage).key(index)
  },
  removeItem(key) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
  setItem(key, value) {
    ;(rememberSession() ? localStorage : sessionStorage).setItem(key, value)
  },
}

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: authStorage,
        storageKey: authStorageKey,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

export const supabaseConfigured = Boolean(supabase)

export function setRememberSession(remember: boolean) {
  moveStoredSession(remember)
}

export function getRememberSession() {
  return rememberSession()
}