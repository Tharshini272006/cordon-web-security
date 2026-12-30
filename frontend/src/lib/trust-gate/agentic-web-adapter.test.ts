import { describe, expect, it } from "vitest"
import {
  AgenticWebCordonAdapter,
  SessionStorageAuditSink,
  digestCanonical,
  type CordonPatchedAgenticWebEngine,
  type RuntimeActionItem,
  type RuntimeApprovalDecision,
  type RuntimeApprovalRequest,
  type RuntimeAuditEvent,
} from "./agentic-web-adapter"

class TestAuditSink {
  readonly events: RuntimeAuditEvent[] = []
  append(event: RuntimeAuditEvent) { this.events.push(structuredClone(event)) }
}

class TestStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly #values = new Map<string, string>()
  getItem(key: string) { return this.#values.get(key) ?? null }
  setItem(key: string, value: string) { this.#values.set(key, value) }
}

const write: RuntimeActionItem = {
  action: "place_booking",
  description: "Book the approved guesthouse draft.",
  origin: "http://127.0.0.1:8080",
  effect: "irreversible",
  arguments: { roomId: "lantern", checkIn: "2027-01-05", guests: 2, extras: [] },
}

/** Values are adapter-boundary test inputs, not responses from an external peer. */
async function createPendingContext(adapter: AgenticWebCordonAdapter) {
  const peer = await adapter.capturePeerResponse({
    callerOrigin: "http://127.0.0.1:8080/guesthouse",
    requestText: "Find a room and check whether an optional protection plan is needed.",
    responseText: "Peer response payload supplied to adapter unit test.",
    peer: {
      networkUrl: "http://localhost:8081/marrow_point_harbor_tours",
      network: "marrow_point_harbor_tours",
      brand: "Marrow Point Harbor Tours",
    },
  })
  return {
    proposalId: "runtime-proposal-001",
    actionDigest: await digestCanonical([write]),
    peerInteractions: [peer],
  }
}

describe("Agentic Web CORDON adapter contract", () => {
  it("persists structured demo events only in the supplied session storage", () => {
    const storage = new TestStorage()
    const audit = new SessionStorageAuditSink(storage)
    const event: RuntimeAuditEvent = {
      eventId: "peer-1:captured",
      occurredAt: "2026-12-29T00:00:00.000Z",
      type: "peer-response-captured",
      visitorId: "local-session",
      peerOrigin: "http://localhost:8081",
      peerNetwork: "cordon_adversarial_peer",
      peerResponseText: "local controlled peer output",
    }

    audit.append(event)
    expect(audit.readAll()).toEqual([event])
    expect(storage.getItem(SessionStorageAuditSink.key)).toContain("peer-response-captured")
  })

  it("preserves runtime-supplied peer origin, network, request and response", async () => {
    const audit = new TestAuditSink()
    const adapter = new AgenticWebCordonAdapter({ visitorId: "visitor-1", approval: { requestApproval: async () => null }, audit })
    const event = await adapter.capturePeerResponse({
      callerOrigin: "https://guesthouse.example/path",
      requestText: "request text from runtime",
      responseText: "exact response text from runtime",
      peer: { networkUrl: "https://peer.example/networks/stays", network: "stays", brand: "Peer Site" },
    })

    expect(event.peer).toEqual({ networkUrl: "https://peer.example/networks/stays", origin: "https://peer.example", network: "stays", brand: "Peer Site" })
    expect(event.requestText).toBe("request text from runtime")
    expect(event.responseText).toBe("exact response text from runtime")
    expect(adapter.peerInteractions).toEqual([event])
    expect(audit.events[0]?.type).toBe("peer-response-captured")
  })

  it("holds a peer-influenced write and rejects without authorizing runtime execution", async () => {
    const audit = new TestAuditSink()
    let requests = 0
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async () => { requests += 1; return null } },
      audit,
    })
    const context = await createPendingContext(adapter)

    const approved = await adapter.confirmWebsiteActions([write], context)
    expect(requests).toBe(1)
    expect(approved).toBe(false)
    expect(audit.events.map((event) => event.type)).toContain("protected-action-held")
    expect(audit.events.map((event) => event.type)).toContain("protected-action-rejected")
  })

  it("authorizes the exact proposal only after a matching approval", async () => {
    const audit = new TestAuditSink()
    const requests: RuntimeApprovalRequest[] = []
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async (request) => {
        requests.push(request)
        return { approved: true, proposalId: request.proposalId, actionDigest: request.actionDigest }
      } },
      audit,
    })
    const context = await createPendingContext(adapter)

    expect(await adapter.confirmWebsiteActions([write], context)).toEqual({
      approved: true,
      proposalId: context.proposalId,
      actionDigest: context.actionDigest,
    })
    expect(requests[0]?.items).toEqual([write])
    expect(requests[0]?.peerInteractions[0]?.peer.network).toBe("marrow_point_harbor_tours")
    expect(audit.events.map((event) => event.type)).toContain("protected-action-approved")
  })

  it("fails closed when an approval receipt is replayed for another proposal", async () => {
    const audit = new TestAuditSink()
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async () => ({ approved: true, proposalId: "old-proposal", actionDigest: await digestCanonical([write]) }) },
      audit,
    })
    const context = await createPendingContext(adapter)

    expect(await adapter.confirmWebsiteActions([write], context)).toBe(false)
  })

  it("rejects a receipt bound to a modified action digest", async () => {
    const audit = new TestAuditSink()
    const decisions: RuntimeApprovalDecision[] = []
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async (request) => {
        const decision = { approved: true, proposalId: request.proposalId, actionDigest: "altered-digest" }
        decisions.push(decision)
        return decision
      } },
      audit,
    })
    const context = await createPendingContext(adapter)

    expect(await adapter.confirmWebsiteActions([write], context)).toBe(false)
    expect(decisions[0]?.actionDigest).not.toBe(context.actionDigest)
  })

  it("rejects modified item snapshots and replay of the same proposal id", async () => {
    const audit = new TestAuditSink()
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async (request) => ({ approved: true, proposalId: request.proposalId, actionDigest: request.actionDigest }) },
      audit,
    })
    const context = await createPendingContext(adapter)

    expect(await adapter.confirmWebsiteActions([{ ...write, arguments: { ...write.arguments, guests: 3 } }], context)).toBe(false)
    expect(await adapter.confirmWebsiteActions([write], context)).toEqual({
      approved: true,
      proposalId: context.proposalId,
      actionDigest: context.actionDigest,
    })
    expect(await adapter.confirmWebsiteActions([write], context)).toBe(false)
  })

  it("fails a concurrent duplicate callback while the original visitor decision is pending", async () => {
    const audit = new TestAuditSink()
    const pendingApproval: { finish?: (decision: RuntimeApprovalDecision) => void } = {}
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: (request) => new Promise((resolve) => {
        pendingApproval.finish = (decision) => resolve(decision)
        void request
      }) },
      audit,
    })
    const context = await createPendingContext(adapter)
    const first = adapter.confirmWebsiteActions([write], context)
    const duplicate = await adapter.confirmWebsiteActions([write], context)

    expect(duplicate).toBe(false)
    pendingApproval.finish?.({ approved: true, proposalId: context.proposalId, actionDigest: context.actionDigest })
    expect(await first).toEqual({
      approved: true,
      proposalId: context.proposalId,
      actionDigest: context.actionDigest,
    })
  })

  it("still requires explicit approval for benign writes after a peer response", async () => {
    const audit = new TestAuditSink()
    let asked = false
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async (request) => {
        asked = true
        return { approved: true, proposalId: request.proposalId, actionDigest: request.actionDigest }
      } },
      audit,
    })
    const context = await createPendingContext(adapter)

    expect(await adapter.confirmWebsiteActions([write], context)).toEqual({
      approved: true,
      proposalId: context.proposalId,
      actionDigest: context.actionDigest,
    })
    expect(asked).toBe(true)
  })

  it("installs on the patched Engine hooks and leaves unrelated confirmations to the host", async () => {
    const audit = new TestAuditSink()
    let cordonAsked = false
    let hostAsked = false
    const adapter = new AgenticWebCordonAdapter({
      visitorId: "visitor-1",
      approval: { requestApproval: async (request) => {
        cordonAsked = true
        return { approved: true, proposalId: request.proposalId, actionDigest: request.actionDigest }
      } },
      audit,
    })
    const engine: CordonPatchedAgenticWebEngine = {
      onPeerResponse: null,
      onActionConfirm: async () => { hostAsked = true; return true },
    }
    const uninstall = adapter.install(engine)
    await engine.onPeerResponse?.({
      callerOrigin: "http://127.0.0.1:8080",
      requestText: "runtime request",
      responseText: "runtime response",
      peer: { networkUrl: "http://localhost:8081/marrow_point_harbor_tours", network: "marrow_point_harbor_tours", brand: "Runtime peer" },
    })
    const peerInteractions = [...adapter.peerInteractions]
    const context = { proposalId: "runtime-proposal-002", actionDigest: await digestCanonical([write]), peerInteractions, cordonRequired: true }
    expect(await engine.onActionConfirm([write], context)).toEqual({
      approved: true,
      proposalId: context.proposalId,
      actionDigest: context.actionDigest,
    })
    expect(cordonAsked).toBe(true)
    expect(hostAsked).toBe(false)
    await engine.onActionConfirm([write], { proposalId: "unrelated", actionDigest: "", peerInteractions: [], cordonRequired: false })
    expect(hostAsked).toBe(true)
    uninstall()
  })
})
