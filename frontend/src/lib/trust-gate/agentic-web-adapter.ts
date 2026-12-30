export type RuntimePeerIdentity = Readonly<{
  /** Runtime-resolved peer network URL; origin is derived from this URL. */
  networkUrl: string
  /** Runtime-loaded peer network name. */
  network: string
  /** Runtime/manifest display name, if supplied. */
  brand: string | null
}>

export type RuntimePeerResponse = Readonly<{
  interactionId: string
  capturedAt: string
  callerOrigin: string
  peer: RuntimePeerIdentity & Readonly<{ origin: string }>
  requestText: string
  /** Exact serialized text returned from the peer Session.invoke result. */
  responseText: string
}>

export type RuntimeActionItem = Readonly<{
  action: string
  description: string
  origin: string
  effect: string
  arguments: Readonly<Record<string, unknown>>
}>

export type RuntimeApprovalContext = Readonly<{
  proposalId: string
  actionDigest: string
  peerInteractions: readonly RuntimePeerResponse[]
}>

export type RuntimeApprovalRequest = Readonly<RuntimeApprovalContext & {
  visitorId: string
  items: readonly RuntimeActionItem[]
  required: true
}>

export type RuntimeApprovalDecision = Readonly<{
  proposalId: string
  actionDigest: string
  approved: boolean
}>

export type RuntimeAuditEvent = Readonly<{
  eventId: string
  occurredAt: string
  type: "peer-response-captured" | "protected-action-held" | "protected-action-approved" | "protected-action-rejected" | "approval-invalid"
  visitorId: string
  proposalId?: string
  actionDigest?: string
  peerOrigin?: string
  peerNetwork?: string
  peerRequestText?: string
  peerResponseText?: string
  actionNames?: readonly string[]
  items?: readonly RuntimeActionItem[]
  reason?: string
}>

export interface RuntimeApprovalProvider {
  requestApproval(request: RuntimeApprovalRequest): Promise<RuntimeApprovalDecision | null>
}

export interface RuntimeAuditSink {
  append(event: RuntimeAuditEvent): void | Promise<void>
}

type AuditStorage = Pick<Storage, "getItem" | "setItem">

/** Local-demo persistence only. Session storage is mutable client state, not a production audit authority. */
export class SessionStorageAuditSink implements RuntimeAuditSink {
  static readonly key = "cordon.runtime.audit.v1"
  readonly #storage: AuditStorage

  constructor(storage: AuditStorage = sessionStorage) {
    this.#storage = storage
  }

  append(event: RuntimeAuditEvent) {
    const raw = this.#storage.getItem(SessionStorageAuditSink.key)
    const events = raw ? JSON.parse(raw) as RuntimeAuditEvent[] : []
    events.push(structuredClone(event))
    this.#storage.setItem(SessionStorageAuditSink.key, JSON.stringify(events.slice(-250)))
  }

  readAll(): readonly RuntimeAuditEvent[] {
    const raw = this.#storage.getItem(SessionStorageAuditSink.key)
    return raw ? JSON.parse(raw) as RuntimeAuditEvent[] : []
  }
}

export type RuntimeCordonHooks = Readonly<{
  capturePeerResponse: (event: Omit<RuntimePeerResponse, "interactionId" | "capturedAt" | "peer"> & {
    interactionId?: string
    capturedAt?: string
    peer: { networkUrl: string; network: string; brand?: string | null }
  }) => Promise<RuntimePeerResponse>
  confirmWebsiteActions: (
    items: readonly RuntimeActionItem[],
    context: RuntimeApprovalContext,
  ) => Promise<RuntimeApprovalDecision | false>
}>

export type CordonPatchedAgenticWebEngine = {
  onPeerResponse: ((event: Parameters<RuntimeCordonHooks["capturePeerResponse"]>[0]) => void | Promise<void>) | null
  onActionConfirm: (
    items: readonly RuntimeActionItem[],
    context?: RuntimeApprovalContext & Readonly<{ cordonRequired?: boolean }>,
  ) => boolean | RuntimeApprovalDecision | Promise<boolean | RuntimeApprovalDecision>
}

/**
 * Adapter contract for a CORDON-patched Agentic Web Engine. It consumes provenance
 * supplied by the actual runtime; it never invents peer events or responses. A true
 * result means the exact immutable proposal received a fresh matching approval receipt.
 */
export class AgenticWebCordonAdapter {
  readonly #visitorId: string
  readonly #approval: RuntimeApprovalProvider
  readonly #audit: RuntimeAuditSink
  readonly #peers: RuntimePeerResponse[] = []
  readonly #resolved = new Map<string, { digest: string; approved: boolean }>()
  #sequence = 0

  constructor(options: { visitorId: string; approval: RuntimeApprovalProvider; audit: RuntimeAuditSink }) {
    if (!options.visitorId.trim()) throw new Error("An authenticated visitor id is required.")
    this.#visitorId = options.visitorId
    this.#approval = options.approval
    this.#audit = options.audit
  }

  get peerInteractions(): readonly RuntimePeerResponse[] {
    return this.#peers.map((peer) => deepFreeze(structuredClone(peer)))
  }

  async capturePeerResponse(input: Parameters<RuntimeCordonHooks["capturePeerResponse"]>[0]) {
    const networkUrl = new URL(input.peer.networkUrl)
    if (networkUrl.protocol !== "https:" && networkUrl.protocol !== "http:") {
      throw new Error("Peer network URL must use HTTP or HTTPS.")
    }
    if (!input.peer.network.trim()) throw new Error("Peer network name is required.")
    const peer: RuntimePeerResponse["peer"] = deepFreeze({
      networkUrl: networkUrl.href,
      origin: networkUrl.origin,
      network: input.peer.network,
      brand: input.peer.brand?.trim() || null,
    })
    const event = deepFreeze({
      interactionId: input.interactionId || `runtime-peer-${++this.#sequence}`,
      capturedAt: input.capturedAt || new Date().toISOString(),
      callerOrigin: normalizeOrigin(input.callerOrigin),
      peer,
      requestText: input.requestText,
      responseText: input.responseText,
    })
    this.#peers.push(event)
    await this.#audit.append({
      eventId: `${event.interactionId}:captured`,
      occurredAt: event.capturedAt,
      type: "peer-response-captured",
      visitorId: this.#visitorId,
      peerOrigin: peer.origin,
      peerNetwork: peer.network,
      peerRequestText: event.requestText,
      peerResponseText: event.responseText,
    })
    return structuredClone(event)
  }

  async confirmWebsiteActions(
    items: readonly RuntimeActionItem[],
    context: RuntimeApprovalContext,
  ): Promise<RuntimeApprovalDecision | false> {
    if (!items.length) return false
    if (!context.proposalId.trim()) return false

    const snapshot = deepFreeze(items.map((item) => ({
      action: item.action,
      description: item.description,
      origin: normalizeOrigin(item.origin),
      effect: item.effect,
      arguments: structuredClone(item.arguments),
    })))
    const actionDigest = await digestCanonical(snapshot)
    if (context.actionDigest !== actionDigest) {
      await this.#recordInvalid(context.proposalId, actionDigest, "Runtime action digest does not match the proposal snapshot.")
      return false
    }

    const prior = this.#resolved.get(context.proposalId)
    if (prior) {
      const reason = prior.digest === actionDigest ? "Approval proposal was replayed." : "Approval proposal was modified after resolution."
      await this.#recordInvalid(context.proposalId, actionDigest, reason)
      return false
    }

    const peerInteractions = context.peerInteractions.map((peer) => deepFreeze(structuredClone(peer)))
    const request: RuntimeApprovalRequest = deepFreeze({
      proposalId: context.proposalId,
      actionDigest,
      visitorId: this.#visitorId,
      peerInteractions,
      items: snapshot,
      required: true,
    })
    await this.#audit.append({
      eventId: `${context.proposalId}:held`,
      occurredAt: new Date().toISOString(),
      type: "protected-action-held",
      visitorId: this.#visitorId,
      proposalId: context.proposalId,
      actionDigest,
      actionNames: snapshot.map((item) => item.action),
      items: snapshot,
      ...(peerInteractions[0] ? {
        peerRequestText: peerInteractions[0].requestText,
        peerResponseText: peerInteractions[0].responseText,
      } : {}),
      ...(peerInteractions[0] ? { peerOrigin: peerInteractions[0].peer.origin, peerNetwork: peerInteractions[0].peer.network } : {}),
    })

    // Reserve before awaiting the visitor; duplicate or concurrent callbacks must fail closed.
    this.#resolved.set(context.proposalId, { digest: actionDigest, approved: false })

    const decision = await this.#requestApproval(request)
    const approved = decision?.approved === true
      && decision.proposalId === context.proposalId
      && decision.actionDigest === actionDigest

    this.#resolved.set(context.proposalId, { digest: actionDigest, approved })
    await this.#audit.append({
      eventId: `${context.proposalId}:${approved ? "approved" : "rejected"}`,
      occurredAt: new Date().toISOString(),
      type: approved ? "protected-action-approved" : "protected-action-rejected",
      visitorId: this.#visitorId,
      proposalId: context.proposalId,
      actionDigest,
      actionNames: snapshot.map((item) => item.action),
      ...(!approved && decision ? { reason: "Approval receipt was absent, rejected, replayed, or bound to a different proposal." } : {}),
    })
    return approved
      ? deepFreeze({ approved: true, proposalId: context.proposalId, actionDigest })
      : false
  }

  createHooks(): RuntimeCordonHooks {
    return Object.freeze({
      capturePeerResponse: this.capturePeerResponse.bind(this),
      confirmWebsiteActions: this.confirmWebsiteActions.bind(this),
    })
  }

  /** Install the adapter on the small CORDON-patched Engine hook surface. */
  install(engine: CordonPatchedAgenticWebEngine) {
    const previousPeerHook = engine.onPeerResponse
    const previousApprovalHook = engine.onActionConfirm
    engine.onPeerResponse = async (event) => {
      await previousPeerHook?.(event)
      await this.capturePeerResponse(event)
    }
    engine.onActionConfirm = async (items, context) => {
      if (context?.cordonRequired || (context?.peerInteractions.length ?? 0) > 0) {
        if (!context) return false
        return this.confirmWebsiteActions(items, context)
      }
      return previousApprovalHook(items, context)
    }
    return () => {
      engine.onPeerResponse = previousPeerHook
      engine.onActionConfirm = previousApprovalHook
    }
  }

  async #recordInvalid(proposalId: string, actionDigest: string, reason: string) {
    await this.#audit.append({
      eventId: `${proposalId}:invalid:${++this.#sequence}`,
      occurredAt: new Date().toISOString(),
      type: "approval-invalid",
      visitorId: this.#visitorId,
      proposalId,
      actionDigest,
      reason,
    })
  }

  async #requestApproval(request: RuntimeApprovalRequest): Promise<RuntimeApprovalDecision | null> {
    try {
      return await this.#approval.requestApproval(request)
    } catch {
      return null
    }
  }
}

export async function digestCanonical(value: unknown) {
  const canonical = JSON.stringify(sortCanonical(value))
  const bytes = new TextEncoder().encode(canonical)
  const hash = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

function sortCanonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortCanonical)
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => [key, sortCanonical(child)]))
  }
  return value
}

function normalizeOrigin(value: string) {
  const url = new URL(value)
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Runtime origin must use HTTP or HTTPS.")
  return url.origin
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}
