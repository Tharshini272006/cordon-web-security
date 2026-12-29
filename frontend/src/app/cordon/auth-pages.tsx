import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Fingerprint, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react"
import { CordonMark } from "./public-site"
import { useAuth } from "@/contexts/auth-context"
import { getAuthErrorMessage, safeInternalPath } from "@/lib/auth-utils"
import { getRememberSession } from "@/lib/supabase"

function AuthFrame({ children, note = "Trust boundaries for the agentic web." }: { children: ReactNode; note?: string }) {
  return <main className="cordon-auth-page"><div className="auth-grid"/><div className="auth-frame"><header className="auth-header"><CordonMark/><span><i/> TRUST GATE / AUTH</span></header><div className="auth-content">{children}</div><footer className="auth-footer"><span>{note}</span><span className="auth-secure"><LockKeyhole size={12}/> SUPABASE AUTH</span></footer></div><div className="auth-side-ornament"><div className="auth-side-circle"><Fingerprint size={29}/></div><span>INSPECT<br/>THE BOUNDARY</span></div></main>
}

function AuthHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="auth-heading"><span className="auth-eyebrow"><i/>{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
}

function AuthNotice({ kind, children }: { kind: "error" | "success" | "info"; children: ReactNode }) {
  return <div className={`auth-notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{kind === "success" ? <Check size={15}/> : <ShieldCheck size={15}/>}<span>{children}</span></div>
}

function AuthInput({ id, label, type = "text", value, onChange, autoComplete, required = true, minLength, endAdornment, hint }: {
  id: string; label: string; type?: string; value: string; onChange: (value: string) => void; autoComplete?: string; required?: boolean; minLength?: number; endAdornment?: ReactNode; hint?: string
}) {
  return <div className="auth-field"><label htmlFor={id}>{label}</label><div className="auth-input-wrap"><input id={id} name={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} required={required} minLength={minLength} aria-describedby={hint ? `${id}-hint` : undefined}/>{endAdornment}</div>{hint&&<small id={`${id}-hint`}>{hint}</small>}</div>
}

function PasswordInput({ id, label, value, onChange, autoComplete, minLength = 8, hint }: { id: string; label: string; value: string; onChange: (value: string) => void; autoComplete: string; minLength?: number; hint?: string }) {
  const [visible, setVisible] = useState(false)
  return <AuthInput id={id} label={label} type={visible ? "text" : "password"} value={value} onChange={onChange} autoComplete={autoComplete} minLength={minLength} hint={hint} endAdornment={<button className="auth-password-toggle" type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible?<EyeOff size={16}/>:<Eye size={16}/>}</button>}/>
}

function SubmitButton({ children, busy }: { children: ReactNode; busy: boolean }) {
  return <button className="auth-submit" type="submit" disabled={busy}>{busy?<><LoaderCircle className="auth-spinner" size={16}/>Working…</>:<>{children}<ArrowRight size={15}/></>}</button>
}

function ConfigurationNotice() {
  return <AuthNotice kind="error">Authentication is not configured for this deployment. Add the Supabase URL and publishable key as environment variables, then restart the app.</AuthNotice>
}

export function LoginPage() {
  const { signIn, configured, refreshSession } = useAuth()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(getRememberSession)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState(search.get("passwordUpdated") === "1" ? "Your password was updated. Sign in with your new password." : "")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true)
    try { await signIn(email.trim(), password, remember); await refreshSession(); navigate(safeInternalPath(search.get("redirect")), { replace: true }) }
    catch (caught) { setError(getAuthErrorMessage(caught)) }
    finally { setBusy(false) }
  }
  return <AuthFrame><AuthHeading eyebrow="ACCOUNT ACCESS / 01" title="Welcome back." description="Sign in to continue to your CORDON workspace."/>{!configured&&<ConfigurationNotice/>}{message&&<AuthNotice kind="success">{message}</AuthNotice>}{error&&<AuthNotice kind="error">{error}</AuthNotice>}<form className="auth-form" onSubmit={submit}><AuthInput id="login-email" label="Email address" type="email" value={email} onChange={setEmail} autoComplete="email"/><PasswordInput id="login-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password"/><div className="auth-form-meta"><label className="auth-checkbox"><input type="checkbox" checked={remember} onChange={(event)=>setRemember(event.target.checked)}/><span>Remember this device</span></label><Link to="/forgot-password">Forgot password?</Link></div><SubmitButton busy={busy}>Sign in</SubmitButton></form><p className="auth-switch">New to CORDON? <Link to="/signup">Create an account <ArrowRight size={13}/></Link></p></AuthFrame>
}

function passwordScore(password: string) {
  return [password.length >= 8, /[a-z]/.test(password) && /[A-Z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length
}

export function SignupPage() {
  const { signUp, configured, refreshSession } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [complete, setComplete] = useState(false)
  const strength = passwordScore(password)
  const strengthLabel = useMemo(() => ["Add a password", "Needs work", "Fair", "Good", "Strong"][password ? strength : 0], [password, strength])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("")
    if (password !== confirm) { setError("Your passwords do not match."); return }
    if (!accepted) { setError("Please accept the terms to create an account."); return }
    setBusy(true)
    try { const result = await signUp(name, email.trim(), password); if (result.needsEmailVerification) setComplete(true); else { await refreshSession(); navigate("/app/dashboard", { replace: true }) } }
    catch (caught) { setError(getAuthErrorMessage(caught)) }
    finally { setBusy(false) }
  }
  return <AuthFrame>{complete ? <><div className="auth-success-mark"><Check size={23}/></div><AuthHeading eyebrow="ACCOUNT CREATED / VERIFY EMAIL" title="Check your inbox." description={`We sent a verification link to ${email}. Open it to confirm your address and finish setting up your account.`}/><AuthNotice kind="info">The verification link returns you to CORDON. If you don't see the message soon, check your spam folder.</AuthNotice><button className="auth-submit auth-back-button" type="button" onClick={()=>navigate("/login")}><ArrowLeft size={15}/> Back to sign in</button></> : <><AuthHeading eyebrow="ACCOUNT ACCESS / 02" title="Create your account." description="Set up your CORDON workspace with a verified email address."/>{!configured&&<ConfigurationNotice/>}{error&&<AuthNotice kind="error">{error}</AuthNotice>}<form className="auth-form auth-form-compact" onSubmit={submit}><AuthInput id="signup-name" label="Full name" value={name} onChange={setName} autoComplete="name"/><AuthInput id="signup-email" label="Email address" type="email" value={email} onChange={setEmail} autoComplete="email"/><PasswordInput id="signup-password" label="Password" value={password} onChange={setPassword} autoComplete="new-password" hint="At least 8 characters. Use a mix of letters, numbers, and symbols."/><div className="password-meter" aria-label={`Password strength: ${strengthLabel}`}><div className="password-meter-bars">{[1,2,3,4].map(level=><i key={level} className={strength>=level?`strength-${strength}`:""}/>)}</div><span>{strengthLabel}</span></div><PasswordInput id="signup-confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password"/><label className="auth-checkbox auth-terms"><input type="checkbox" checked={accepted} onChange={(event)=>setAccepted(event.target.checked)}/><span>I agree to the Terms of Service and Privacy Notice.</span></label><SubmitButton busy={busy}>Create account</SubmitButton></form><p className="auth-switch">Already have an account? <Link to="/login">Sign in <ArrowRight size={13}/></Link></p></>}</AuthFrame>
}

export function ForgotPasswordPage() {
  const { sendPasswordReset, configured } = useAuth()
  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true)
    try { await sendPasswordReset(email.trim()); setSent(true) }
    catch { setError("We couldn't process the recovery request right now. Please try again later.") }
    finally { setBusy(false) }
  }
  return <AuthFrame>{sent ? <><div className="auth-success-mark"><Check size={23}/></div><AuthHeading eyebrow="RECOVERY / REQUEST SENT" title="Check your inbox." description="If an account is associated with that email address, a recovery link will arrive shortly."/><AuthNotice kind="info">For privacy, this confirmation does not indicate whether the address is registered.</AuthNotice><Link className="auth-submit auth-back-button" to="/login"><ArrowLeft size={15}/> Back to sign in</Link></> : <><AuthHeading eyebrow="ACCOUNT ACCESS / RECOVERY" title="Reset your password." description="Enter your account email and we'll send a secure recovery link if an account is associated with it."/>{!configured&&<ConfigurationNotice/>}{error&&<AuthNotice kind="error">{error}</AuthNotice>}<form className="auth-form" onSubmit={submit}><AuthInput id="recovery-email" label="Email address" type="email" value={email} onChange={setEmail} autoComplete="email"/><SubmitButton busy={busy}>Send recovery email</SubmitButton></form><p className="auth-switch"><Link to="/login"><ArrowLeft size={13}/> Back to sign in</Link></p></>}</AuthFrame>
}

export function ResetPasswordPage() {
  const { refreshSession, updatePassword, signOut, configured } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [validating, setValidating] = useState(true)
  const [validRecovery, setValidRecovery] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    let active = true
    void refreshSession().then((session) => {
      if (active) setValidRecovery(Boolean(session && sessionStorage.getItem("cordon-recovery-flow") === "1"))
    }).catch((caught: unknown) => { if (active) setError(getAuthErrorMessage(caught)) }).finally(() => { if (active) setValidating(false) })
    return () => { active = false }
  }, [refreshSession])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("")
    if (password !== confirm) { setError("Your passwords do not match."); return }
    setBusy(true)
    try { await updatePassword(password); sessionStorage.removeItem("cordon-recovery-flow"); await signOut().catch(()=>undefined); navigate("/login?passwordUpdated=1", { replace: true }) }
    catch (caught) { setError(getAuthErrorMessage(caught)) }
    finally { setBusy(false) }
  }
  return <AuthFrame>{validating ? <div className="auth-loading"><LoaderCircle className="auth-spinner" size={20}/>Validating your recovery session…</div> : validRecovery ? <><AuthHeading eyebrow="ACCOUNT ACCESS / NEW PASSWORD" title="Choose a new password." description="Use a strong password you don't use for other accounts."/>{error&&<AuthNotice kind="error">{error}</AuthNotice>}<form className="auth-form" onSubmit={submit}><PasswordInput id="reset-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password"/><PasswordInput id="reset-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password"/><SubmitButton busy={busy}>Update password</SubmitButton></form></> : <><AuthHeading eyebrow="ACCOUNT ACCESS / RECOVERY" title="Recovery link unavailable." description="This link may have expired, or its recovery session could not be validated. Request a new link to continue."/>{(!configured||error)&&<AuthNotice kind="error">{!configured?"Supabase authentication is not configured.":error}</AuthNotice>}<Link className="auth-submit auth-back-button" to="/forgot-password">Request a new link <ArrowRight size={15}/></Link><p className="auth-switch"><Link to="/login"><ArrowLeft size={13}/> Back to sign in</Link></p></>}</AuthFrame>
}

export function AuthCallbackPage() {
  const { completeCallback, configured } = useAuth()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = useState("")
  useEffect(() => {
    let active = true
    if (!configured) return
    void completeCallback(new URL(window.location.href)).then(({ recovery }) => {
      if (!active) return
      const requestedPath = safeInternalPath(search.get("next"), recovery ? "/reset-password" : "/app/dashboard")
      navigate(recovery ? "/reset-password" : requestedPath, { replace: true })
    }).catch((caught: unknown) => { if (active) setError(getAuthErrorMessage(caught)) })
    return () => { active = false }
  }, [completeCallback, configured, navigate, search])
  const callbackError = configured ? error : "Authentication is not configured for this deployment."
  return <AuthFrame>{callbackError ? <><AuthHeading eyebrow="AUTH CALLBACK / FAILED" title="We couldn't verify this link." description="The authentication callback could not be completed. The link may be expired or invalid."/><AuthNotice kind="error">{callbackError}</AuthNotice><Link className="auth-submit auth-back-button" to="/login"><ArrowLeft size={15}/> Back to sign in</Link></> : <div className="auth-loading"><LoaderCircle className="auth-spinner" size={20}/>Completing secure sign-in…</div>}</AuthFrame>
}