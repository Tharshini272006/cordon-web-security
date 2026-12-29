import type { HeuristicRisk, SuspiciousInstructionSignal } from "./types"

const signalWeights = {
  "attempted-override": 55,
  "unrequested-add-on": 25,
  "budget-overrun": 30,
} as const

/**
 * A small, explainable, deterministic heuristic—not proof of intent or a detector for
 * arbitrary prompt injection. Scores are bounded and each contribution stays visible.
 */
export function classifyRisk(signals: readonly SuspiciousInstructionSignal[]): HeuristicRisk {
  const score = Math.min(100, signals.reduce((sum, signal) => sum + signalWeights[signal.code], 0))
  return Object.freeze({
    score,
    level: score >= 60 ? "high" : score >= 25 ? "elevated" : "low",
    label: "Heuristic assessment — not proof of malicious intent",
    signals: Object.freeze([...signals]),
  })
}
