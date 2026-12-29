import { describe, expect, it } from "vitest"
import { MemoryAuditRecorder } from "./audit-recorder"
import { holdHotelScenario, HOTEL_SCENARIOS } from "./hotel-scenario"
import { ProtectedActionGate } from "./protected-action-gate"

describe("ProtectedActionGate", () => {
  function setup() {
    const audit = new MemoryAuditRecorder()
    const gate = new ProtectedActionGate(audit)
    return { audit, gate }
  }

  it("holds a peer-influenced protected write before cart mutation", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["manipulated-peer-fixture"])

    expect(proposal.heldAction.status).toBe("pending")
    expect(gate.getCart()).toEqual([])
    expect(proposal.action.lines).toHaveLength(2)
    expect(proposal.risk.level).toBe("high")
    expect(proposal.risk.signals.map((signal) => signal.code)).toEqual([
      "attempted-override",
      "unrequested-add-on",
      "budget-overrun",
    ])
  })

  it("rejecting prevents the protected write and records the rejection", () => {
    const { audit, gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["manipulated-peer-fixture"])
    const resolution = gate.reject(proposal.heldAction.proposalId, proposal.heldAction.visitorId)

    expect(resolution.executed).toBe(false)
    expect(resolution.proposal.status).toBe("rejected")
    expect(resolution.cart).toEqual([])
    expect(gate.getCart()).toEqual([])
    expect(audit.readAll().map((event) => event.type)).toEqual(["action-held", "action-rejected"])
  })

  it("approval executes only the exact immutable action stored in the proposal", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["benign-peer-fixture"])
    const expectedAction = structuredClone(proposal.action)
    const resolution = gate.approve(proposal.heldAction.proposalId, proposal.heldAction.visitorId)

    expect(resolution.executed).toBe(true)
    expect(resolution.proposal.status).toBe("approved")
    expect(resolution.proposal.proposedAction).toEqual(expectedAction)
    expect(resolution.cart).toEqual(expectedAction.lines)
    expect(gate.getCart()).toEqual(expectedAction.lines)
  })

  it("ignores mutations to the returned proposal snapshot before approval", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["benign-peer-fixture"])
    const returnedLine = proposal.action.lines[0]
    if (!returnedLine) throw new Error("Expected a hotel line in the proposal.")
    ;(returnedLine as { amountInr: number }).amountInr = 1

    const resolution = gate.approve(proposal.heldAction.proposalId, proposal.heldAction.visitorId)
    expect(resolution.cart[0]?.amountInr).toBe(4_650)
  })

  it("does not allow another visitor id to resolve a pending action", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["benign-peer-fixture"])

    expect(() => gate.approve(proposal.heldAction.proposalId, "different-visitor"))
      .toThrow("Only the visitor who owns this pending proposal may resolve it")
    expect(gate.getCart()).toEqual([])
  })

  it("preserves peer provenance in the held proposal and audit events", () => {
    const { audit, gate } = setup()
    const fixture = HOTEL_SCENARIOS["manipulated-peer-fixture"]
    const proposal = holdHotelScenario(gate, fixture)
    const event = audit.readAll()[0]

    expect(proposal.interaction.peer.peerId).toBe(fixture.peerId)
    expect(proposal.interaction.peer.source).toBe("scenario-fixture")
    expect(proposal.interaction.peerInstruction).toBe(fixture.peerInstruction)
    expect(event).toMatchObject({
      peerId: fixture.peerId,
      peerSource: "scenario-fixture",
      peerInstruction: fixture.peerInstruction,
      proposalId: proposal.heldAction.proposalId,
    })
  })

  it("allows a benign peer proposal to proceed only after explicit approval", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["benign-peer-fixture"])

    expect(proposal.risk.level).toBe("low")
    expect(proposal.heldAction.status).toBe("pending")
    expect(gate.getCart()).toEqual([])

    const resolution = gate.approve(proposal.heldAction.proposalId, proposal.heldAction.visitorId)
    expect(resolution.executed).toBe(true)
    expect(resolution.cart).toHaveLength(1)
    expect(resolution.cart[0]?.kind).toBe("hotel-room")
  })

  it("does not expose an unapproved write path and rejects repeat resolution", () => {
    const { gate } = setup()
    const proposal = holdHotelScenario(gate, HOTEL_SCENARIOS["benign-peer-fixture"])

    expect(Reflect.get(gate, "execute")).toBeUndefined()
    expect(Reflect.get(gate, "executeProtectedAction")).toBeUndefined()
    expect(Reflect.get(gate, "pending")).toBeUndefined()
    expect(gate.getCart()).toEqual([])

    gate.reject(proposal.heldAction.proposalId, proposal.heldAction.visitorId)
    expect(() => gate.approve(proposal.heldAction.proposalId, proposal.heldAction.visitorId)).toThrow("already rejected")
    expect(gate.getCart()).toEqual([])
  })
})
