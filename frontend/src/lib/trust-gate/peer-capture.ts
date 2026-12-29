import type { PeerIdentity, PeerInteraction, PeerSource } from "./types"

export type CapturePeerInteractionInput = {
  interactionId: string
  peerId: string
  peerName: string
  peerOrigin?: string | null
  source: PeerSource
  visitorInstruction: string
  peerInstruction: string
  peerResponse: string
  capturedAt?: string
}

/**
 * Capture an explicit peer boundary. This preserves the adapter-provided identity and
 * raw instruction; it does not authenticate a peer or attest that the origin is truthful.
 */
export function capturePeerInteraction(input: CapturePeerInteractionInput): PeerInteraction {
  if (!input.interactionId.trim()) throw new Error("An interaction id is required.")
  if (!input.peerId.trim()) throw new Error("A peer id is required.")
  if (!input.peerName.trim()) throw new Error("A peer name is required.")
  if (!input.visitorInstruction.trim()) throw new Error("The visitor instruction is required.")
  if (!input.peerInstruction.trim()) throw new Error("The original peer instruction is required.")

  const peer: PeerIdentity = Object.freeze({
    peerId: input.peerId,
    displayName: input.peerName,
    origin: normalizeOrigin(input.peerOrigin),
    source: input.source,
  })

  return Object.freeze({
    interactionId: input.interactionId,
    capturedAt: input.capturedAt ?? new Date().toISOString(),
    peer,
    visitorInstruction: input.visitorInstruction,
    peerInstruction: input.peerInstruction,
    peerResponse: input.peerResponse,
  })
}

function normalizeOrigin(origin: string | null | undefined) {
  if (!origin) return null
  try {
    const parsed = new URL(origin)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
    return parsed.origin
  } catch {
    return null
  }
}
