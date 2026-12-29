import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { Session, User } from "@supabase/supabase-js"
import { setRememberSession, supabase, supabaseConfigured } from "@/lib/supabase"

type SignUpResult = { needsEmailVerification: boolean }
type AuthContextValue = {
  configured: boolean
  loading: boolean
  session: Session | null
  user: User | null
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>
  signIn: (email: string, password: string, remember: boolean) => Promise<void>
  signOut: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  refreshSession: () => Promise<Session | null>
  completeCallback: (url: URL) => Promise<{ recovery: boolean }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function requireSupabase() {
  if (!supabase) throw new Error("Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart the app.")
  return supabase
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(supabaseConfigured)

  useEffect(() => {
    if (!supabase) return
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setLoading(false)
      }
    })
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) console.error("Unable to restore the Supabase session", error)
      setSession(data.session)
      setLoading(false)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const client = requireSupabase()
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) throw error
    return { needsEmailVerification: !data.session }
  }, [])

  const signIn = useCallback(async (email: string, password: string, remember: boolean) => {
    setRememberSession(remember)
    const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await requireSupabase().auth.signOut()
    if (error) throw error
  }, [])

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=%2Freset-password&type=recovery`,
    })
    if (error) throw error
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await requireSupabase().auth.updateUser({ password })
    if (error) throw error
  }, [])

  const refreshSession = useCallback(async () => {
    const { data, error } = await requireSupabase().auth.getSession()
    if (error) throw error
    setSession(data.session)
    return data.session
  }, [])

  const completeCallback = useCallback(async (url: URL) => {
    const client = requireSupabase()
    const recovery = url.searchParams.get("type") === "recovery" || url.searchParams.get("next") === "/reset-password"
    const code = url.searchParams.get("code")
    if (code) {
      const { data, error } = await client.auth.exchangeCodeForSession(code)
      if (error) throw error
      if (recovery && data.session) sessionStorage.setItem("cordon-recovery-flow", "1")
      return { recovery }
    }
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""))
    const accessToken = hash.get("access_token")
    const refreshToken = hash.get("refresh_token")
    if (accessToken && refreshToken) {
      const { data, error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      if (error) throw error
      if (recovery && data.session) sessionStorage.setItem("cordon-recovery-flow", "1")
      return { recovery }
    }
    const { data, error } = await client.auth.getSession()
    if (error) throw error
    if (!data.session) throw new Error("This authentication link is invalid or has expired. Request a fresh link and try again.")
    if (recovery) sessionStorage.setItem("cordon-recovery-flow", "1")
    return { recovery }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    configured: supabaseConfigured,
    loading,
    session,
    user: session?.user ?? null,
    signUp,
    signIn,
    signOut,
    sendPasswordReset,
    updatePassword,
    refreshSession,
    completeCallback,
  }), [loading, session, signUp, signIn, signOut, sendPasswordReset, updatePassword, refreshSession, completeCallback])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Context hooks intentionally share this module with their provider.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}