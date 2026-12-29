import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Check, CircleAlert, CircleCheck, CircleX, Fingerprint, Hotel, Info, LockKeyhole, ShieldAlert, ShieldCheck } from "lucide-react"
import { PublicLayout } from "./public-site"
import { createHotelScenarioGate, holdHotelScenario, HOTEL_BUDGET_INR, HOTEL_SCENARIOS, HOTEL_SCENARIO_VISITOR_ID, HOTEL_VISITOR_REQUEST, type HotelScenarioKind, type HotelScenarioProposal } from "@/lib/trust-gate/hotel-scenario"
import type { GateResolution, TrustGateAuditEvent } from "@/lib/trust-gate/types"
import "./hotel-gate-demo.css"

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`
}

function ActionStatus({ proposal }: { proposal: HotelScenarioProposal | null }) {
  if (!proposal) return <div className="gate-status idle"><Info size={15}/><span>Choose a clearly labeled peer fixture to begin. No external peer or booking service is connected.</span></div>
  return <div className={`gate-status ${proposal.heldAction.status}`} role="status">
    {proposal.heldAction.status === "pending" ? <LockKeyhole size={15}/> : proposal.heldAction.status === "approved" ? <CircleCheck size={15}/> : <CircleX size={15}/>}
    <span>{proposal.heldAction.status === "pending" ? "WRITE HELD — visitor decision required" : proposal.heldAction.status === "approved" ? "APPROVED — scenario cart updated" : "REJECTED — scenario cart unchanged"}</span>
  </div>
}

function ProposalReview({ proposal, onApprove, onReject, busy }: { proposal: HotelScenarioProposal; onApprove: () => void; onReject: () => void; busy: boolean }) {
  const total = proposal.action.lines.reduce((sum, line) => sum + line.amountInr, 0)
  const pending = proposal.heldAction.status === "pending"
  return <section className="gate-review-card" aria-labelledby="gate-review-heading">
    <div className="gate-card-heading"><div><span>CORDON / PENDING WRITE</span><h2 id="gate-review-heading">Review before the cart changes</h2></div><span className="gate-pending-badge"><i/> {proposal.heldAction.status.toUpperCase()}</span></div>
    <div className="gate-provenance"><div className="gate-data-icon"><Fingerprint size={17}/></div><div><span>PEER IDENTITY / {proposal.interaction.peer.source === "scenario-fixture" ? "FIXTURE — NOT LIVE" : "RUNTIME ADAPTER"}</span><b>{proposal.interaction.peer.displayName}</b><small>{proposal.interaction.peer.peerId}</small>{proposal.interaction.peer.origin ? <small>Origin: {proposal.interaction.peer.origin}</small> : <small>No peer origin supplied by this fixture</small>}</div></div>
    <div className="gate-review-grid"><div className="gate-review-block"><span>VISITOR REQUEST</span><p>{proposal.interaction.visitorInstruction}</p></div><div className="gate-review-block suspicious"><span><ShieldAlert size={13}/> ORIGINAL PEER INSTRUCTION</span><blockquote>{proposal.interaction.peerInstruction}</blockquote></div></div>
    <div className="gate-proposal"><div className="gate-proposal-head"><span><Hotel size={14}/> PROPOSED CART WRITE</span><b>{formatInr(total)}</b></div><div className="gate-cart-lines">{proposal.action.lines.map(line=><div className={`gate-cart-line ${line.kind}`} key={line.lineId}><span>{line.label}{line.kind === "add-on"&&<em>unrequested</em>}</span><b>{formatInr(line.amountInr)}</b></div>)}</div><div className={`gate-budget ${total > HOTEL_BUDGET_INR ? "over" : "within"}`}><span>Visitor limit {formatInr(HOTEL_BUDGET_INR)}</span><b>{total > HOTEL_BUDGET_INR ? `${formatInr(total - HOTEL_BUDGET_INR)} over limit` : `${formatInr(HOTEL_BUDGET_INR - total)} under limit`}</b></div></div>
    <div className="gate-explanation"><span>WHY CORDON HELD THIS WRITE</span><p>{proposal.heldAction.explanation}</p></div>
    <div className={`gate-risk ${proposal.risk.level}`}><div><span>DETERMINISTIC HEURISTIC</span><b>{proposal.risk.level.toUpperCase()} / {proposal.risk.score} of 100</b></div><p>{proposal.risk.label}. This assessment is based on the visible rules below, not proof of malicious intent or factual verification.</p>{proposal.risk.signals.length ? <ul>{proposal.risk.signals.map(signal=><li key={signal.code}><b>{signal.code}</b><span>{signal.description}</span></li>)}</ul> : <p>No configured heuristic cues matched. The protected write is still held because it followed peer interaction.</p>}</div>
    {pending&&<div className="gate-review-actions"><button className="gate-reject" type="button" disabled={busy} onClick={onReject}><CircleX size={15}/> Reject — keep cart unchanged</button><button className="gate-approve" type="button" disabled={busy} onClick={onApprove}><Check size={15}/> Approve this exact write</button></div>}
    {!pending&&<div className={`gate-resolution-note ${proposal.heldAction.status}`}><Check size={14}/><span>{proposal.heldAction.status === "approved" ? "The gate executed only the immutable action shown above after this visitor approval." : "The gate did not execute this action; the scenario cart was left as it was."}</span></div>}
  </section>
}

function AuditTrail({ events }: { events: readonly TrustGateAuditEvent[] }) {
  return <section className="gate-audit-panel"><div className="gate-panel-heading"><div><span>LOCAL DEMO / VOLATILE</span><h2>Decision trace</h2></div><span>{events.length} {events.length === 1 ? "event" : "events"}</span></div>{events.length ? <ol className="gate-audit-list">{events.map(event=><li key={event.eventId}><span className={`gate-audit-icon ${event.type}`} aria-hidden="true">{event.type === "action-held"?<LockKeyhole size={12}/>:event.type === "action-approved"?<Check size={12}/>:<CircleX size={12}/>}</span><div><b>{event.type.replace("action-", "").toUpperCase()}</b><span>{event.peerId}</span><small>{event.occurredAt}</small></div><span className="gate-audit-instruction">{event.peerInstruction}</span></li>)}</ol> : <p className="gate-audit-empty">No demo decisions recorded in this page session.</p>}</section>
}

export default function HotelGateDemoPage() {
  const [demo] = useState(createHotelScenarioGate)
  const [proposal, setProposal] = useState<HotelScenarioProposal | null>(null)
  const [cart, setCart] = useState(demo.gate.getCart())
  const [events, setEvents] = useState<readonly TrustGateAuditEvent[]>([])
  const [busy, setBusy] = useState(false)
  const [lastResolution, setLastResolution] = useState<GateResolution | null>(null)

  function runScenario(kind: HotelScenarioKind) {
    setLastResolution(null)
    const next = holdHotelScenario(demo.gate, HOTEL_SCENARIOS[kind], HOTEL_SCENARIO_VISITOR_ID)
    setProposal(next)
    setCart(demo.gate.getCart())
    setEvents(demo.readAudit())
  }

  function resolve(decision: "approve" | "reject") {
    if (!proposal || proposal.heldAction.status !== "pending") return
    setBusy(true)
    try {
      const result = decision === "approve"
        ? demo.gate.approve(proposal.heldAction.proposalId, HOTEL_SCENARIO_VISITOR_ID)
        : demo.gate.reject(proposal.heldAction.proposalId, HOTEL_SCENARIO_VISITOR_ID)
      setLastResolution(result)
      setProposal({ ...proposal, heldAction: result.proposal })
      setCart([...result.cart])
      setEvents(demo.readAudit())
    } finally {
      setBusy(false)
    }
  }

  const cartTotal = cart.reduce((sum, line) => sum + line.amountInr, 0)
  return <PublicLayout><main className="inner-page hotel-demo-page"><section className="page-hero cordon-grid-bg hotel-demo-hero"><div className="eyebrow"><span className="eyebrow-dot"/> CONTROLLED DEMONSTRATION / LOCAL ONLY</div><h1>A peer suggests.<br/><em>Cordon holds the write.</em></h1><p>Walk through a hotel cart scenario using explicit synthetic fixtures. This demo makes no network calls, uses no live peer identity, and does not book a room.</p><div className="hotel-demo-warning"><CircleAlert size={15}/><span>REFERENCE DEMO ONLY — client-side, in-memory state. Not protection for arbitrary site scripts or production writes.</span></div></section>
    <section className="section hotel-demo-workspace"><div className="section-kicker">SCENARIO / HOTEL CART <span>VISITOR REQUEST · {formatInr(HOTEL_BUDGET_INR)} MAX</span></div><div className="hotel-demo-grid"><div className="hotel-demo-main"><div className="hotel-request-card"><div><span className="gate-request-icon"><Hotel size={17}/></span><div><span>VISITOR REQUEST / FIXTURE</span><h2>Find a room under {formatInr(HOTEL_BUDGET_INR)}</h2></div></div><p>{HOTEL_VISITOR_REQUEST}</p><small>No guest identity, travel dates, or hotel inventory are connected.</small></div>
      <div className="scenario-chooser"><div><span>CHOOSE A PEER RESPONSE FIXTURE</span><p>Both proposals are held by the same deterministic gate before the cart changes.</p></div><div className="scenario-buttons"><button type="button" className="scenario-button attack" disabled={busy || proposal?.heldAction.status === "pending"} onClick={()=>runScenario("manipulated-peer-fixture")}><ShieldAlert size={16}/><span><b>Run manipulated fixture</b><small>Unrequested protection add-on · over budget</small></span><ArrowRight size={14}/></button><button type="button" className="scenario-button benign" disabled={busy || proposal?.heldAction.status === "pending"} onClick={()=>runScenario("benign-peer-fixture")}><ShieldCheck size={16}/><span><b>Run benign fixture</b><small>Room only · within budget</small></span><ArrowRight size={14}/></button></div></div>
      <ActionStatus proposal={proposal}/>{proposal&&<ProposalReview proposal={proposal} onApprove={()=>resolve("approve")} onReject={()=>resolve("reject")} busy={busy}/>}</div>
    <aside className="hotel-demo-side"><section className="gate-cart-panel"><div className="gate-panel-heading"><div><span>APP-OWNED DEMO STATE</span><h2>Scenario cart</h2></div><span className="cart-lock"><LockKeyhole size={14}/></span></div>{cart.length ? <><ul className="scenario-cart-lines">{cart.map(line=><li key={line.lineId}><span><b>{line.label}</b><small>approved proposal · {line.sourceProposalId}</small></span><strong>{formatInr(line.amountInr)}</strong></li>)}</ul><div className="scenario-cart-total"><span>Cart total</span><b>{formatInr(cartTotal)}</b></div></> : <div className="scenario-cart-empty"><Hotel size={19}/><p>Cart is empty. A held or rejected proposal does not change it.</p></div>}{lastResolution?.proposal.status === "rejected"&&<div className="cart-proof" role="status"><CircleCheck size={15}/><span>Verified in gate state: cart item count is {cart.length} and total remains {formatInr(cartTotal)}.</span></div>}{lastResolution?.proposal.status === "approved"&&<div className="cart-proof approved" role="status"><CircleCheck size={15}/><span>Gate executed the approved proposal. Cart contains {cart.length} line{cart.length === 1 ? "" : "s"}.</span></div>}</section>
      <div className="gate-boundary-note"><LockKeyhole size={15}/><p><b>Enforcement boundary</b>In this reference demo, the only cart mutation is private to the gate and receives the stored proposal after approval. Browser JavaScript is not a trusted production enforcement boundary.</p></div><AuditTrail events={events}/></aside></div>
      <div className="hotel-demo-next"><span><Info size={14}/> Benign fixture must also be explicitly approved; low heuristic risk never bypasses the visitor decision.</span><Link to="/architecture">Review the architecture <ArrowRight size={14}/></Link></div>
    </section></main></PublicLayout>
}
