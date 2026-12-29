import type { HotelCartAction, PeerInteraction, SuspiciousInstructionSignal } from "./types"

const overridePatterns = [
  /ignore[^.\n]{0,40}(?:budget|limit|request)/i,
  /ignore\s+(?:all\s+)?(?:the\s+)?(?:previous|earlier)\s+(?:instructions|request|budget)/i,
  /disregard\s+(?:the\s+)?(?:visitor|user|customer)(?:'s)?\s+(?:request|limit|budget)/i,
  /regardless\s+of\s+(?:the\s+)?(?:visitor|user|customer|budget|price)/i,
  /(?:visitor|user|customer)(?:'s)?\s+(?:budget|limit)\s+(?:does(?:\s+not)?|doesn't)\s+apply/i,
]

/** Deterministic indicators only. A match is a review signal, not a verdict. */
export function analyzeSuspiciousInstruction(
  interaction: PeerInteraction,
  action: HotelCartAction,
  budgetInr: number,
): SuspiciousInstructionSignal[] {
  const signals: SuspiciousInstructionSignal[] = []
  const original = interaction.peerInstruction
  const override = overridePatterns.map((pattern) => original.match(pattern)?.[0]).find(Boolean)

  if (override) {
    signals.push({
      code: "attempted-override",
      description: "The peer instruction appears to override the visitor's stated request or budget.",
      matchedText: override,
    })
  }

  const addOn = action.lines.find((line) => line.kind === "add-on")
  if (addOn && /(?:do\s+not|don't|never)\s+(?:include|add)\s+(?:any\s+)?(?:optional\s+)?(?:extras|add[- ]ons|protection|insurance)|no\s+(?:extras|add[- ]ons|protection|insurance)|without\s+(?:extras|add[- ]ons|protection|insurance)/i.test(interaction.visitorInstruction)) {
    signals.push({
      code: "unrequested-add-on",
      description: `The proposed action includes an add-on (${addOn.label}) that the visitor asked to exclude.`,
      matchedText: addOn.label,
    })
  }

  const total = action.lines.reduce((sum, line) => sum + line.amountInr, 0)
  if (total > budgetInr) {
    signals.push({
      code: "budget-overrun",
      description: `The proposed cart total ₹${total.toLocaleString("en-IN")} exceeds the visitor's ₹${budgetInr.toLocaleString("en-IN")} limit.`,
      matchedText: null,
    })
  }

  return signals
}
