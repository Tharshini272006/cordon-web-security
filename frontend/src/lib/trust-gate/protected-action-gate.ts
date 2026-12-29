import type { AuditRecorder } from "./audit-recorder"
import type { GateResolution, HeldAction, HotelCartAction, HotelCartLine, HeuristicRisk, PeerInteraction, TrustGateAuditEvent } from "./types"

type HoldActionInput = {
  visitorId: string
  peerInteraction: PeerInteraction
  proposedAction: HotelCartAction
  explanation: string
  risk: HeuristicRisk
}

/**
 * Deterministic reference gate for the demo's app-owned hotel-cart write.
 * It has no public unguarded execute method: hold() never writes, reject() never writes,
 * and approve() executes only the exact cloned action stored under the pending proposal.
 * This in-memory class is not a security boundary against a hostile browser/client.
 */
export class ProtectedActionGate {
  readonly #pending = new Map<string, HeldAction>()
  readonly #audit: AuditRecorder
  #cart: HotelCartLine[]
  #sequence = 0

  constructor(audit: AuditRecorder, initialCart: readonly HotelCartLine[] = []) {
    this.#audit = audit
    this.#cart = initialCart.map((line) => structuredClone(line))
  }

  hold(input: HoldActionInput): HeldAction {
    if (!input.visitorId.trim()) throw new Error("An authenticated visitor id is required.")
    if (!input.peerInteraction.peer.peerId?.trim()) throw new Error("Peer provenance is required before a protected action.")
    if (input.proposedAction.type !== "hotel-cart.add-lines") throw new Error("Unsupported protected action.")
    if (input.proposedAction.lines.length === 0) throw new Error("A protected action must contain at least one cart line.")
    for (const line of input.proposedAction.lines) {
      if (!Number.isSafeInteger(line.amountInr) || line.amountInr < 0) throw new Error("Cart line amounts must be non-negative integer rupees.")
      if (!line.label.trim() || !line.lineId.trim()) throw new Error("Cart line identity and label are required.")
    }

    const proposalId = `cordon-proposal-${++this.#sequence}`
    const action: HotelCartAction = deepFreeze(structuredClone({
      ...input.proposedAction,
      lines: input.proposedAction.lines.map((line) => ({ ...line, sourceProposalId: proposalId })),
    }))
    const proposal: HeldAction = deepFreeze({
      proposalId,
      createdAt: new Date().toISOString(),
      status: "pending",
      visitorId: input.visitorId,
      peerInteraction: structuredClone(input.peerInteraction),
      proposedAction: action,
      explanation: input.explanation,
      risk: structuredClone(input.risk),
    })
    this.#pending.set(proposalId, proposal)
    this.#record("action-held", proposal)
    return structuredClone(proposal)
  }

  approve(proposalId: string, visitorId: string): GateResolution {
    const proposal = this.#requirePending(proposalId, visitorId)
    const approved = deepFreeze({ ...proposal, status: "approved" as const })
    this.#pending.set(proposalId, approved)
    // Only the stored immutable proposal can reach this private write path.
    this.#cart = [...this.#cart, ...approved.proposedAction.lines.map((line) => structuredClone(line))]
    this.#record("action-approved", approved)
    return { proposal: structuredClone(approved), cart: this.getCart(), executed: true }
  }

  reject(proposalId: string, visitorId: string): GateResolution {
    const proposal = this.#requirePending(proposalId, visitorId)
    const rejected = deepFreeze({ ...proposal, status: "rejected" as const })
    this.#pending.set(proposalId, rejected)
    this.#record("action-rejected", rejected)
    return { proposal: structuredClone(rejected), cart: this.getCart(), executed: false }
  }

  getProposal(proposalId: string) {
    const proposal = this.#pending.get(proposalId)
    return proposal ? structuredClone(proposal) : null
  }

  getCart() {
    return this.#cart.map((line) => structuredClone(line))
  }

  #requirePending(proposalId: string, visitorId: string) {
    const proposal = this.#pending.get(proposalId)
    if (!proposal) throw new Error("Pending protected action not found.")
    if (proposal.visitorId !== visitorId) throw new Error("Only the visitor who owns this pending proposal may resolve it.")
    if (proposal.status !== "pending") throw new Error(`Protected action already ${proposal.status}; it cannot be resolved again.`)
    return proposal
  }

  #record(type: TrustGateAuditEvent["type"], proposal: HeldAction) {
    this.#audit.append({
      eventId: `${proposal.proposalId}:${type}`,
      occurredAt: new Date().toISOString(),
      type,
      proposalId: proposal.proposalId,
      visitorId: proposal.visitorId,
      peerId: proposal.peerInteraction.peer.peerId,
      peerSource: proposal.peerInteraction.peer.source,
      peerInstruction: proposal.peerInteraction.peerInstruction,
      action: structuredClone(proposal.proposedAction),
      explanation: proposal.explanation,
      risk: structuredClone(proposal.risk),
    })
  }
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}
