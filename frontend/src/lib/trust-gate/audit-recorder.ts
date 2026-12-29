import type { TrustGateAuditEvent } from "./types"

export interface AuditRecorder {
  append(event: TrustGateAuditEvent): void
  readAll(): readonly TrustGateAuditEvent[]
}

/** In-memory reference recorder for the local demo. Not durable or tamper-resistant. */
export class MemoryAuditRecorder implements AuditRecorder {
  readonly #events: TrustGateAuditEvent[] = []

  append(event: TrustGateAuditEvent) {
    this.#events.push(Object.freeze(structuredClone(event)))
  }

  readAll() {
    return this.#events.map((event) => structuredClone(event))
  }
}
