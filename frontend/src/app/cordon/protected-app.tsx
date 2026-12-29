import { useState } from "react"
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { Activity, ArrowRight, BellRing, BookOpenText, Boxes, Fingerprint, LayoutDashboard, LockKeyhole, LogOut, Network, Search, Settings2, ShieldAlert, ShieldCheck, Terminal, UserRound } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { safeInternalPath } from "@/lib/auth-utils"
import "./cordon.css"

const appNavigation = [
  { path: "/app/dashboard", label: "Overview", icon: LayoutDashboard },
  { path: "/app/discover", label: "Discover", icon: Search },
  { path: "/app/network", label: "Network", icon: Network },
  { path: "/app/threats", label: "Threats", icon: ShieldAlert },
  { path: "/app/approvals", label: "Approvals", icon: BellRing },
  { path: "/app/logs", label: "Audit logs", icon: Activity },
  { path: "/app/lab", label: "Integration lab", icon: Terminal },
  { path: "/app/settings", label: "Settings", icon: Settings2 },
]

export function ProtectedLayout() {
  const { configured, loading, user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState("")

  if (loading) return <div className="cordon-app-loading" role="status">Restoring your secure session…</div>
  if (!configured) return <div className="cordon-app-loading"><div><ShieldCheck/><h1>Authentication is not configured.</h1><p>Add the Supabase environment variables to enable protected workspace routes.</p><Link to="/login">Go to sign in</Link></div></div>
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(safeInternalPath(`${location.pathname}${location.search}`, "/app/dashboard"))}`} replace />

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError("")
    try { await signOut(); navigate("/login", { replace: true }) }
    catch (error) { setSignOutError(error instanceof Error ? error.message : "Unable to sign out. Try again.") }
    finally { setSigningOut(false) }
  }

  const displayName = typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
    ? user.user_metadata.full_name.trim()
    : user.email ?? "CORDON member"

  return <div className="cordon-app-shell">
    <aside className="cordon-app-sidebar">
      <Link to="/" className="cordon-app-brand" aria-label="CORDON public site"><span className="cordon-app-mark">C</span><b>CORDON</b><small>TRUST GATE</small></Link>
      <div className="cordon-app-nav-label">WORKSPACE</div>
      <nav className="cordon-app-nav" aria-label="Workspace navigation">{appNavigation.map(({ path, label, icon: Icon })=><NavLink key={path} to={path} className={({isActive})=>isActive?"active":""}><Icon size={16}/><span>{label}</span></NavLink>)}</nav>
      <div className="cordon-app-sidebar-bottom"><div className="app-sidebar-boundary"><ShieldCheck size={15}/><span>BOUNDARY STATUS</span><b>SESSION ACTIVE</b></div><Link to="/architecture"><BookOpenText size={14}/>Architecture overview<ArrowRight size={13}/></Link></div>
    </aside>
    <div className="cordon-app-content">
      <header className="cordon-app-topbar"><div className="app-breadcrumb"><span>WORKSPACE</span><b>/</b><span>{appNavigation.find(item=>item.path===location.pathname)?.label ?? "Overview"}</span></div><div className="app-user-menu"><span className="app-user-avatar"><UserRound size={15}/></span><span className="app-user-name">{displayName}</span><button type="button" onClick={handleSignOut} disabled={signingOut}><LogOut size={14}/>{signingOut?"Signing out":"Sign out"}</button></div></header>
      <main className="cordon-app-main"><Outlet context={{ user, signOutError }}/>{signOutError&&<p className="app-action-error" role="alert">{signOutError}</p>}</main>
    </div>
  </div>
}

const areaContent: Record<string, { title: string; eyebrow: string; description: string; icon: typeof Search; emptyTitle: string; emptyDescription: string }> = {
  discover: { title: "Discover", eyebrow: "WORKSPACE / SOURCES", description: "Review the agent sources and peer connections configured for this workspace.", icon: Search, emptyTitle: "No source directory connected", emptyDescription: "CORDON does not have a source-discovery service configured for this workspace yet. No source records are being simulated." },
  network: { title: "Agent network", eyebrow: "WORKSPACE / RELATIONSHIPS", description: "Understand the peer relationships that shape agent-to-agent workflows.", icon: Network, emptyTitle: "Network data is not connected", emptyDescription: "Connect a supported agent inventory before viewing relationships. This page intentionally shows no sample network data." },
  threats: { title: "Threat review", eyebrow: "WORKSPACE / INSPECTION", description: "Review inspection findings from the trust boundaries you configure.", icon: ShieldAlert, emptyTitle: "No inspection feed connected", emptyDescription: "There is no threat-detection feed attached to this workspace. CORDON does not generate or imply findings without a configured source." },
  approvals: { title: "Approvals", eyebrow: "WORKSPACE / HUMAN CHECKPOINTS", description: "Review protected actions that are routed to an authorized visitor.", icon: BellRing, emptyTitle: "Approval provider not connected", emptyDescription: "No approval workflow is configured in this workspace. Pending actions will appear here only after a real integration is connected." },
  logs: { title: "Audit logs", eyebrow: "WORKSPACE / TRACEABILITY", description: "Review inspection and approval events recorded by connected workflows.", icon: Activity, emptyTitle: "Audit event source not connected", emptyDescription: "There are no connected event sources to display. No example or synthetic audit entries are being presented as real activity." },
  lab: { title: "Integration lab", eyebrow: "WORKSPACE / IMPLEMENTATION", description: "Map CORDON’s trust checkpoints onto the peer exchanges and protected writes in your system.", icon: Terminal, emptyTitle: "Integration workspace", emptyDescription: "Use the architecture reference to plan your workflow boundary. Runtime connectors and backend operations are not configured in this frontend." },
}

function EmptyWorkspace({ icon: Icon, title, description, linkTo, linkLabel }: { icon: typeof Search; title: string; description: string; linkTo?: string; linkLabel?: string }) {
  return <section className="app-empty-card"><div className="app-empty-icon"><Icon size={20}/></div><h2>{title}</h2><p>{description}</p>{linkTo&&linkLabel&&<Link to={linkTo}>{linkLabel}<ArrowRight size={14}/></Link>}</section>
}

export function ProtectedAreaPage() {
  const location = useLocation()
  const section = location.pathname.split("/").at(-1) ?? "dashboard"
  const { user } = useAuth()
  if (section === "dashboard") return <>
    <div className="app-page-heading"><span>WORKSPACE / OVERVIEW</span><h1>Trust boundaries, at a glance.</h1><p>CORDON workspace access is connected to your Supabase identity. Product data services are not configured here.</p></div>
    <div className="app-identity-card"><div className="app-identity-icon"><Fingerprint size={19}/></div><div><span>AUTHENTICATED IDENTITY</span><b>{user?.email}</b><small>{user?.user_metadata?.full_name ?? "CORDON account"}</small></div><i><ShieldCheck size={15}/> SESSION RESTORED</i></div>
    <div className="app-section-title"><h2>Workspace areas</h2><span>ROUTES / 08</span></div><div className="app-area-grid">{appNavigation.slice(1).map(({path,label,icon:Icon})=><Link className="app-area-card" key={path} to={path}><span><Icon size={17}/></span><b>{label}</b><small>Open workspace area</small><ArrowRight size={14}/></Link>)}</div>
    <EmptyWorkspace icon={Boxes} title="No product data service connected" description="This signed-in workspace shell is ready for integration. It does not show fabricated agents, findings, approvals, or logs." linkTo="/architecture" linkLabel="Review the architecture"/>
  </>
  if (section === "settings") return <><div className="app-page-heading"><span>WORKSPACE / ACCOUNT</span><h1>Account settings</h1><p>Manage your current identity and session.</p></div><div className="app-settings-card"><div className="app-settings-row"><span className="app-settings-icon"><UserRound size={16}/></span><div><small>FULL NAME</small><b>{user?.user_metadata?.full_name || "Not provided"}</b></div></div><div className="app-settings-row"><span className="app-settings-icon"><LockKeyhole size={16}/></span><div><small>EMAIL ADDRESS</small><b>{user?.email}</b></div></div><div className="app-settings-row"><span className="app-settings-icon"><ShieldCheck size={16}/></span><div><small>AUTHENTICATION</small><b>Supabase Auth session</b></div></div></div><p className="app-settings-note">Password changes are available through the <Link to="/forgot-password">recovery flow</Link>. Workspace integrations are not configured in this frontend.</p></>
  const content = areaContent[section] ?? areaContent.discover
  const Icon = content.icon
  return <><div className="app-page-heading"><span>{content.eyebrow}</span><h1>{content.title}</h1><p>{content.description}</p></div><EmptyWorkspace icon={Icon} title={content.emptyTitle} description={content.emptyDescription} linkTo={section==="lab"?"/architecture":"/app/settings"} linkLabel={section==="lab"?"Open architecture reference":"View account settings"}/></>
}

export default ProtectedLayout
