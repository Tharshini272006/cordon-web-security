import { useState, type ReactNode } from "react"
import { Link, NavLink } from "react-router-dom"
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDot,
  Command,
  Eye,
  Fingerprint,
  GitBranch,
  LockKeyhole,
  Menu,
  Network,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react"
import "./cordon.css"

const navigation = [
  { to: "/features", label: "Features" },
  { to: "/architecture", label: "Architecture" },
  { to: "/demo/hotel-gate", label: "Demo" },
]

export function CordonMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="cordon-brand" aria-label="CORDON home">
      <span className="cordon-mark" aria-hidden="true"><span /></span>
      {!compact && <span className="cordon-wordmark">CORDON</span>}
    </Link>
  )
}

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className="cordon-header">
      <div className="cordon-header-inner">
        <CordonMark />
        <nav className="cordon-desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? "active" : ""}>{item.label}</NavLink>)}
          <Link to="/#approach">Approach</Link>
        </nav>
        <div className="cordon-header-actions">
          <Link className="cordon-login-link" to="/login">Sign in</Link>
          <Link className="cordon-button cordon-button-small" to="/signup">Get started <ArrowUpRight size={15} /></Link>
        </div>
        <button className="cordon-mobile-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menuOpen && <nav className="cordon-mobile-nav" aria-label="Mobile navigation">
        {navigation.map((item) => <Link key={item.to} onClick={() => setMenuOpen(false)} to={item.to}>{item.label}<ChevronRight size={16} /></Link>)}
        <Link to="/#approach" onClick={() => setMenuOpen(false)}>Approach<ChevronRight size={16} /></Link>
        <Link onClick={() => setMenuOpen(false)} to="/login">Sign in<ChevronRight size={16} /></Link>
        <Link onClick={() => setMenuOpen(false)} to="/signup">Get started<ArrowUpRight size={16} /></Link>
      </nav>}
    </header>
  )
}

export function PublicFooter() {
  return <footer className="cordon-footer">
    <div className="cordon-footer-main">
      <div className="cordon-footer-brand"><CordonMark /><p>Trust boundaries for the agentic web.</p></div>
      <div className="cordon-footer-links"><div><span>PRODUCT</span><Link to="/features">Features</Link><Link to="/architecture">Architecture</Link></div><div><span>ACCOUNT</span><Link to="/signup">Get started</Link><Link to="/login">Sign in</Link></div><div><span>RESOURCES</span><Link to="/architecture#flow">Architecture walkthrough</Link><Link to="/features">Security controls</Link></div></div>
    </div>
    <div className="cordon-footer-bottom"><span>© {new Date().getFullYear()} CORDON. Trust gate for the agentic web.</span><span className="cordon-footer-status"><i /> Designed for explicit boundaries</span></div>
  </footer>
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return <div className="cordon-site"><PublicHeader />{children}<PublicFooter /></div>
}

const capabilityIcons = [Eye, GitBranch, Fingerprint, LockKeyhole, Terminal]
const capabilityData = [
  { number: "01", title: "Inspect peer instructions", description: "Review what a connected agent is asking your agent to do before it becomes part of the working context.", tag: "INPUT BOUNDARY" },
  { number: "02", title: "Analyze peer responses", description: "Examine returned content at the boundary, where untrusted instructions can be identified and handled deliberately.", tag: "OUTPUT BOUNDARY" },
  { number: "03", title: "Attribute influence", description: "Keep the source of peer-provided information visible as it moves through an agent workflow.", tag: "PROVENANCE" },
  { number: "04", title: "Confirm consequential actions", description: "Route protected writes through an approval point, rather than allowing sensitive actions to happen implicitly.", tag: "HUMAN CONTROL" },
  { number: "05", title: "Retain an audit trail", description: "Create a reviewable record of inspection and approval decisions for the workflows you choose to protect.", tag: "TRACEABILITY" },
]

function AgentDiagram() {
  return <div className="agent-visual" aria-label="CORDON inspects communications between a caller agent and an external peer before a protected action">
    <div className="visual-topline"><span><i /> ILLUSTRATIVE / POLICY VIEW</span><span>REFERENCE / MODEL</span></div>
    <div className="agent-orbit orbit-one" /><div className="agent-orbit orbit-two" />
    <div className="agent-node caller-node"><div className="agent-node-icon"><Command size={19} /></div><span>CALLER AGENT</span><small>workspace / orchestration</small><b className="node-live">IN WORKFLOW</b></div>
    <div className="agent-node peer-node"><div className="agent-node-icon peer-icon"><Network size={19} /></div><span>PEER AGENT</span><small>external / untrusted</small><b className="node-peer">EXTERNAL</b></div>
    <div className="agent-link link-out"><span className="link-label">request</span><i /></div>
    <div className="agent-link link-return"><span className="link-label">response</span><i /></div>
    <div className="cordon-gate"><div className="gate-icon"><ShieldCheck size={18} /></div><span>CORDON GATE</span><small>inspect · attribute · hold</small><div className="gate-lines"><i /><i /><i /></div></div>
    <div className="visual-event"><span className="event-check"><Check size={12} /></span><span>INSPECTION CHECKPOINT</span><time>illustrative</time></div>
    <div className="visual-caption"><span>UNTRUSTED CONTEXT</span><ArrowDownRight size={14} /><span>CONTROLLED ACTION</span></div>
  </div>
}

export function LandingPage() {
  return <PublicLayout><main>
    <section className="cordon-hero cordon-grid-bg"><div className="hero-inner">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> TRUST BOUNDARIES FOR AGENTIC SYSTEMS</div>
        <h1>Give every agent<br />a <em>trust boundary.</em></h1>
        <p className="hero-tagline">Inspect peer instructions. Attribute influence. Hold consequential writes.</p>
        <p className="hero-description">As agents collaborate, instructions and intent cross system boundaries. CORDON helps teams inspect that exchange and keep consequential actions under control.</p>
        <div className="hero-buttons"><Link to="/signup" className="cordon-button">Get started <ArrowRight size={16} /></Link><Link to="/login" className="cordon-button-secondary">Sign in <ArrowUpRight size={15} /></Link></div>
        <div className="hero-footnote"><Shield size={14} /> A review layer for the agentic web <span /> No black-box security promises</div>
      </div><AgentDiagram />
    </div><div className="hero-scroll"><span /> A deliberate boundary between agents and action</div></section>

    <section className="section problem-section"><div className="section-kicker">THE TRUST GAP <span>01 / CONTEXT</span></div><div className="problem-grid"><h2>Collaboration moves fast.<br /><em>Trust needs a boundary.</em></h2><div><p>When one agent consults another, peer-provided instructions and responses can shape what happens next. That influence is easy to lose sight of across a workflow.</p><p>CORDON adds an explicit inspection and approval layer around the exchanges and writes your team chooses to protect.</p><Link className="text-link" to="/features">Explore the capabilities <ArrowRight size={15} /></Link></div></div>
      <div className="risk-strip"><div><span className="risk-icon"><Eye size={16} /></span><span>Instructions arrive from outside your boundary</span></div><div><span className="risk-icon"><GitBranch size={16} /></span><span>Influence spreads across agent handoffs</span></div><div><span className="risk-icon"><LockKeyhole size={16} /></span><span>Writes need an intentional checkpoint</span></div></div>
    </section>

    <section className="section approach-section" id="approach"><div className="section-kicker">THE CORDON APPROACH <span>02 / CONTROL</span></div><div className="approach-head"><h2>Three stages.<br /><em>One clear boundary.</em></h2><p>Make the trust decision visible at the moments it matters: when context arrives, when influence moves, and before a protected write.</p></div>
      <div className="stage-grid">{[{n:"01",icon:Eye,title:"Inspect",desc:"Examine peer instructions and responses before they are trusted or acted upon."},{n:"02",icon:Fingerprint,title:"Attribute",desc:"Preserve source and influence context so teams can understand where direction came from."},{n:"03",icon:ShieldCheck,title:"Hold",desc:"Pause selected consequential writes for explicit visitor approval."}].map(({n,icon:Icon,title,desc})=><article className="stage-card" key={n}><div className="stage-card-top"><span>{n} / 03</span><Icon size={19}/></div><h3>{title}</h3><p>{desc}</p><div className="stage-card-bottom"><span className="stage-line"/><span>CORDON CONTROL</span></div></article>)}</div>
    </section>

    <section className="architecture-teaser"><div className="section-kicker">A BOUNDARY YOU CAN SEE <span>03 / ARCHITECTURE</span></div><div className="teaser-grid"><div><h2>Not another agent.<br /><em>A gate in the workflow.</em></h2><p>CORDON sits between external peer exchange and protected action. Inspect the flow, understand the checkpoints, and see where a person can approve.</p><Link to="/architecture" className="cordon-button-secondary">Explore the architecture <ArrowRight size={15}/></Link></div><div className="mini-flow"><div className="mini-flow-row"><span className="mini-agent"><Command size={15}/></span><span>Caller agent</span><b>01</b></div><div className="mini-flow-connector"><i /></div><div className="mini-flow-row active"><span className="mini-agent"><ShieldCheck size={15}/></span><span>Cordon inspection</span><b>02</b></div><div className="mini-flow-connector"><i /></div><div className="mini-flow-row"><span className="mini-agent"><Network size={15}/></span><span>Peer response</span><b>03</b></div><div className="mini-flow-connector"><i /></div><div className="mini-flow-row approve"><span className="mini-agent"><LockKeyhole size={15}/></span><span>Approval → protected action</span><b>04</b></div></div></div></section>

    <section className="section capabilities-section"><div className="section-kicker">BUILT AROUND THE BOUNDARIES <span>04 / CAPABILITIES</span></div><div className="capabilities-heading"><h2>Make trust<br /><em>operational.</em></h2><p>Focused controls for teams building agent workflows. Configure protection around the exchanges and actions that matter to your environment.</p></div><div className="capability-list">{capabilityData.map((item,index)=>{const Icon=capabilityIcons[index];return <article key={item.number} className="capability-row"><span className="capability-num">{item.number}</span><div className="capability-icon"><Icon size={18}/></div><div className="capability-copy"><span>{item.tag}</span><h3>{item.title}</h3><p>{item.description}</p></div><ArrowUpRight className="capability-arrow" size={17}/></article>})}</div><Link to="/features" className="text-link capabilities-link">See all features <ArrowRight size={15}/></Link></section>

    <section className="demo-band"><div className="demo-glow"/><div><div className="section-kicker">CONTROLLED DEMO <span>05 / LOCAL FIXTURE</span></div><h2>See a peer-influenced<br/><em>write held for review.</em></h2><p>Run a clearly labeled hotel scenario and inspect what the visitor sees before a cart write can proceed.</p><Link to="/demo/hotel-gate" className="cordon-button">Run hotel gate demo <ArrowRight size={15}/></Link></div><div className="demo-stamp"><Sparkles size={16}/><span>LOCAL<br/>REFERENCE FLOW</span></div></section>
  </main></PublicLayout>
}

export function FeaturesPage() {
  return <PublicLayout><main className="inner-page"><section className="page-hero cordon-grid-bg"><div className="eyebrow"><span className="eyebrow-dot"/> CAPABILITIES / CONTROL SURFACE</div><h1>Trust is a workflow.<br/><em>Make it inspectable.</em></h1><p>CORDON helps teams reason about peer instructions, trace influence, and keep selected writes behind an explicit approval point.</p><Link className="cordon-button" to="/signup">Get started <ArrowRight size={15}/></Link></section><section className="section feature-details"><div className="section-kicker">THE CONTROL SURFACE <span>01—05 / CAPABILITIES</span></div>{capabilityData.map((item,index)=>{const Icon=capabilityIcons[index];return <article className="feature-detail" key={item.number}><div className="feature-detail-heading"><span>{item.number}</span><Icon size={21}/></div><div><span className="feature-tag">{item.tag}</span><h2>{item.title}</h2><p>{item.description}</p><p className="feature-note">Designed to support review and control in your configured workflow—not to replace your security program or make decisions on your behalf.</p></div><div className="feature-visual"><div className="feature-visual-top"><span><i/> INSPECTION POINT</span><span>CORDON / {item.number}</span></div><div className="feature-visual-content"><div className="feature-signal"><CircleDot size={17}/><span>BOUNDARY EVENT</span></div><div className="signal-row"><span className="signal-label">SOURCE</span><span>{index === 2 ? "peer / attributed" : "external peer"}</span><Check size={14}/></div><div className="signal-row"><span className="signal-label">POLICY</span><span>{index === 3 ? "approval required" : "inspect before trust"}</span><Check size={14}/></div><div className="signal-row"><span className="signal-label">RECORD</span><span>{index === 4 ? "reviewable event" : "context preserved"}</span><Check size={14}/></div></div></div></article>})}</section><section className="demo-band feature-cta"><div><div className="section-kicker">NEXT / ARCHITECTURE</div><h2>See how the pieces<br/><em>fit together.</em></h2><Link to="/architecture" className="cordon-button">View architecture <ArrowRight size={15}/></Link></div><Network className="feature-cta-icon" size={88}/></section></main></PublicLayout>
}

const architectureSteps = [
  { label: "Caller agent", detail: "The workflow's initiating agent prepares a request to consult an external peer.", icon: Command, boundary: "YOUR WORKFLOW" },
  { label: "External peer agent", detail: "A separate agent returns content across a trust boundary. Treat its instructions as external input until inspected.", icon: Network, boundary: "EXTERNAL CONTEXT" },
  { label: "Instruction inspection", detail: "CORDON provides a checkpoint to inspect instructions before they are accepted into the working context.", icon: Eye, boundary: "INSPECT" },
  { label: "Response inspection", detail: "Returned peer content can be examined at the boundary before it influences downstream work.", icon: Fingerprint, boundary: "ATTRIBUTE" },
  { label: "Action wrapper", detail: "Selected consequential actions are routed through a protected-action boundary rather than being invoked implicitly.", icon: GitBranch, boundary: "PROTECTED PATH" },
  { label: "Visitor approval", detail: "An authorized visitor can review the pending action and decide whether to approve it.", icon: ShieldCheck, boundary: "HUMAN CHECKPOINT" },
  { label: "Protected action", detail: "Only after the configured approval decision does the workflow continue to the protected action.", icon: LockKeyhole, boundary: "CONTROLLED WRITE" },
]

export function ArchitecturePage() {
  const [selected, setSelected] = useState(0)
  const current = architectureSteps[selected]
  const CurrentIcon = current.icon
  return <PublicLayout><main className="inner-page"><section className="page-hero architecture-hero cordon-grid-bg"><div className="eyebrow"><span className="eyebrow-dot"/> SYSTEM DESIGN / REFERENCE FLOW</div><h1>Inspect the exchange.<br/><em>Gate the action.</em></h1><p>CORDON introduces explicit inspection and approval checkpoints in agent-to-agent workflows. Select a stage to explore its role in the flow.</p><a className="cordon-button" href="#flow">Explore the flow <ArrowDownRight size={15}/></a></section><section className="section architecture-section" id="flow"><div className="section-kicker">REFERENCE ARCHITECTURE <span>SELECT A NODE TO INSPECT</span></div><div className="architecture-layout"><div className="architecture-map" role="group" aria-label="Interactive architecture flow">{architectureSteps.map((step,index)=>{const Icon=step.icon;return <div className="architecture-step-wrap" key={step.label}><button className={`architecture-step ${selected===index?"selected":""} ${index===1?"external-step":""} ${index===5?"approval-step":""}`} aria-pressed={selected===index} onClick={()=>setSelected(index)}><span className="architecture-step-icon"><Icon size={17}/></span><span className="architecture-step-copy"><small>{String(index+1).padStart(2,"0")} / {step.boundary}</small><b>{step.label}</b></span><ChevronRight size={15} className="architecture-step-arrow"/></button>{index<architectureSteps.length-1&&<div className="architecture-connector"><i/></div>}</div>})}</div><aside className="architecture-inspector"><div className="inspector-top"><span>STAGE INSPECTOR</span><span>0{selected+1} / 07</span></div><div className="inspector-icon"><CurrentIcon size={21}/></div><span className="inspector-boundary">{current.boundary}</span><h2>{current.label}</h2><p>{current.detail}</p><div className="inspector-meta"><span><i/> FLOW STATE</span><b>{selected===5?"APPROVAL POINT":"INSPECTABLE"}</b></div><div className="inspector-switch"><button onClick={()=>setSelected((selected+architectureSteps.length-1)%architectureSteps.length)} aria-label="Previous stage">←</button><button onClick={()=>setSelected((selected+1)%architectureSteps.length)} aria-label="Next stage">→</button></div></aside></div><div className="architecture-disclaimer"><Shield size={15}/><p>This is a conceptual reference flow. Implementations should define their own trust policy, approval roles, and protected-action scope.</p></div></section><section className="architecture-principles"><div><span>01 / ISOLATE</span><h3>Keep the peer boundary explicit.</h3><p>External instructions and responses remain distinguishable from the caller's own context.</p></div><div><span>02 / ATTRIBUTE</span><h3>Preserve the origin of influence.</h3><p>Make it easier for operators to review which input shaped a downstream decision.</p></div><div><span>03 / HOLD</span><h3>Make consequential writes deliberate.</h3><p>Use an approval checkpoint for the actions your team has designated as protected.</p></div></section><section className="demo-band architecture-end"><div><div className="section-kicker">PUT A TRUST BOUNDARY IN PLACE</div><h2>Start with your<br/><em>highest-consequence flow.</em></h2><Link to="/signup" className="cordon-button">Get started <ArrowRight size={15}/></Link></div><div className="architecture-end-terminal"><span><Terminal size={14}/> CORDON / FLOW</span><code><i>$</i> inspect(peer.instruction)<br/><i>$</i> attribute(source, influence)<br/><i>$</i> hold(protected.write)<br/><b>await visitor.approval()</b></code></div></section></main></PublicLayout>
}