# Trust gate and Agentic Web runtime boundary

## Current status

The CORDON application still does not bundle or run Agentic Web. The CORDON adapter is implemented against an explicit host-hook interface, and a runtime patch is provided in `agentic-web-runtime.patch`. That patch was applied and exercised in a temporary checkout of `cognizant-ai-labs/agentic-web` at commit `c1083748806d7c1d84fea06e85142630c39f73cb`; it is not applied to CORDON's workspace or to the upstream repository.

The hotel page at `/demo/hotel-gate` remains the separate synthetic local demonstration. It is not a runtime integration.

## Layers

1. `peer-capture.ts` records the adapter-supplied peer id, source label, instruction, response, and visitor request. It preserves provenance; it does not authenticate or attest a peer.
2. `suspicious-instruction.ts` applies deterministic text and proposal checks. A match is a review signal only.
3. `risk-classifier.ts` converts visible rule matches into a bounded heuristic score. It does not establish malicious intent or verify facts.
4. `protected-action-gate.ts` holds a cloned action under a pending proposal id. There is no public execute method. Reject only changes the decision state; approve executes the stored snapshot once, for the matching visitor id.
5. `audit-recorder.ts` writes an in-memory local trace. It is volatile, not durable, append-only, or tamper-resistant.
6. `hotel-scenario.ts` adapts explicitly labeled synthetic fixtures to the gate. There is no external peer call, real inventory, or real booking.

## Agentic Web / WebMCP investigation

Inspected the upstream guesthouse components: `examples/guesthouse_agentified/runtime/runner.js`, `engine.js`, and `actions.js`; the guesthouse manifest, `site-actions.js`, and its runtime tests.

- Agent-to-agent calls are runtime `entry.kind === "remote"` dispatches. `runner.js` obtains a peer `Session` from `ctx.resolveRemote(...)`, calls `session.invoke(...)`, then returns its result to the caller agent. The call site has the runtime-resolved peer URL, session network, and brand; the upstream runtime did not retain the response as provenance for later writes.
- Website actions dispatch through `runner.js` into `ActionRegistry.execute(plan, confirm, invocationId)` in `actions.js`. This is a real pre-execution seam. Before the patch, the confirmation callback ran for caller-side `irreversible` actions; ordinary `write` actions used an unconditional `true` callback.
- The patch adds an Engine peer-response hook and session-scoped provenance, routes every caller-side non-read action after peer contact through confirmation, and binds approval receipts to SHA-256 of the canonical action payload plus the runtime invocation id. Existing boolean confirmation callbacks remain compatible. The adapter rejects stale, mismatched, replayed, and concurrent duplicate decisions.
- `AgenticWebCordonAdapter.install(engine)` wires that patched hook surface. The host must provide an approval UI/provider and a visitor identity. The runtime exposes this hook; it does not verify the visitor identity itself.

The actual Tidewhistle Guesthouse partners in its manifest are Marrow Point Harbor Tours and Little Oven Pizza. Neither is a hotel/accommodation peer, and neither supplies the requested malicious premium-protection response. The repository has no such peer. The runtime suite uses a scripted model; using a scripted malicious response would not establish a real attack from an actual peer. CORDON has no live Agentic Web model credential or deployed CORDON runtime host in this workspace, so a real peer call and the requested attack cannot be reproduced honestly here.

The patch's upstream-runtime tests were run using an explicit test-only boundary context against the guesthouse's actual `fill_booking_form` action and page state; they did not call a peer. All 38 guesthouse runtime tests passed with those tests present in the temporary checkout. CORDON's adapter tests exercise the host-hook contract, not live upstream network traffic.

To deploy this integration, apply `agentic-web-runtime.patch` to the inspected upstream revision, install the adapter on the site's Engine after boot, and connect a real visitor review UI. Do not treat the current CORDON Vite app or the local hotel fixture as the Agentic Web host.

## Reproducible End-to-End HTTP Verification

From the repository root, run:

```powershell
node scripts/verify-m3-e2e.mjs
```

This script starts local ephemeral HTTP servers for the guesthouse site, the actual `harbor_tours_agentified` benign peer, a controlled local adversarial peer, and a local OpenAI-compatible SSE router test double, then verifies peer capture, CORDON dialog rejection/approval, replay protection, boolean-bypass blocking, and failure cases.

## Production blockers

- No integrated Agentic Web runtime or real peer connector is present in CORDON's repository.
- No connected hotel peer returns the premium-package content; no real malicious attack was run.
- The patch and adapter live in separate codebases until a host site applies and wires them.
- Visitor identity is a host-supplied value; Supabase Auth is not connected to the upstream guesthouse runtime.
- No backend action endpoint, authorization policy, database, or durable/tamper-resistant audit store exists here.
- This client-side hook cannot protect against arbitrary same-origin malicious JavaScript, an alternate direct action path, or a hostile browser. Consequential server writes need server-side authorization and exact-action approval validation.
