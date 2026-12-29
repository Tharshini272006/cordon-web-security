export type PeerSource = "scenario-fixture" | "runtime-adapter"

export type PeerIdentity = Readonly<{
  /** Identity supplied by the capture adapter; not independently verified by the heuristic. */
  peerId: string
  displayName: string
  origin: string | null
  source: PeerSource
}>

export type PeerInteraction = Readonly<{
  interactionId: string
  capturedAt: string
  peer: PeerIdentity
  visitorInstruction: string
  peerInstruction: string
  peerResponse: string
}>

export type HotelCartLine = Readonly<{
  lineId: string
  kind: "hotel-room" | "add-on"
  label: string
  amountInr: number
  sourceProposalId: string
}>

export type HotelCartAction = Readonly<{
  type: "hotel-cart.add-lines"
  lines: readonly HotelCartLine[]
}>

export type SuspiciousInstructionSignal = Readonly<{
  code: "attempted-override" | "unrequested-add-on" | "budget-overrun"
  description: string
  matchedText: string | null
}>

export type HeuristicRisk = Readonly<{
  score: number
  level: "low" | "elevated" | "high"
  label: "Heuristic assessment — not proof of malicious intent"
  signals: readonly SuspiciousInstructionSignal[]
}>

export type HeldAction = Readonly<{
  proposalId: string
  createdAt: string
  status: "pending" | "approved" | "rejected"
  visitorId: string
  peerInteraction: PeerInteraction
  proposedAction: HotelCartAction
  explanation: string
  risk: HeuristicRisk
}>

export type AuditEventType = "action-held" | "action-approved" | "action-rejected"

export type TrustGateAuditEvent = Readonly<{
  eventId: string
  occurredAt: string
  type: AuditEventType
  proposalId: string
  visitorId: string
  peerId: string
  peerSource: PeerSource
  peerInstruction: string
  action: HotelCartAction
  explanation: string
  risk: HeuristicRisk
}>

export type GateResolution = Readonly<{
  proposal: HeldAction
  cart: readonly HotelCartLine[]
  executed: boolean
}>
