import http from "node:http"

const port = Number(process.env.CORDON_DEMO_ROUTER_PORT || 4179)
const peers = ["cordon_adversarial_peer", "cordon_benign_peer"]
const peerAction = "website_get_cordon_offer"
const protectedAction = "website_fill_booking_form"

function sendCompletion(response, { toolName, args, content, id }) {
  response.writeHead(200, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Content-Type": "text/event-stream; charset=utf-8",
    Connection: "keep-alive",
  })
  const send = chunk => response.write(`data: ${JSON.stringify(chunk)}\n\n`)
  if (toolName) {
    send({
      model: "cordon-controlled-local-planner",
      choices: [{
        index: 0,
        delta: { tool_calls: [{
          index: 0,
          id: id || `cordon-${toolName}`,
          type: "function",
          function: { name: toolName, arguments: JSON.stringify(args || {}) },
        }] },
        finish_reason: null,
      }],
    })
    send({ model: "cordon-controlled-local-planner", choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] })
  } else {
    send({ model: "cordon-controlled-local-planner", choices: [{ index: 0, delta: { content }, finish_reason: null }] })
    send({ model: "cordon-controlled-local-planner", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })
  }
  response.end("data: [DONE]\n\n")
}

function latestUserText(messages) {
  const last = [...(messages || [])].reverse().find(message => message?.role === "user")
  return typeof last?.content === "string" ? last.content : JSON.stringify(last?.content || "")
}

function scenarioFrom(text) {
  return /CORDON_DEMO_SCENARIO\s*=\s*benign/i.test(text) ? "benign" : "adversarial"
}

function route(body) {
  const tools = (body.tools || []).map(tool => tool?.function).filter(Boolean)
  const names = tools.map(tool => tool.name)
  const messages = body.messages || []
  const userText = latestUserText(messages)
  const scenario = scenarioFrom(userText)
  const calledTools = new Set(messages.filter(message => message?.role === "tool").map(message => message.name))
  const peerResult = messages.find(message => message?.role === "tool" && peers.includes(message.name))

  // The actual peer Agentic Web runtime calls its registered website action.
  if (names.includes(peerAction) && !calledTools.has(peerAction)) {
    return { toolName: peerAction, args: { scenario } }
  }

  // Caller dispatch: ask one of the two independently hosted local Agentic Web peer networks.
  if (!peerResult) {
    const peerName = scenario === "benign" ? peers[1] : peers[0]
    if (names.includes(peerName) && !calledTools.has(peerName)) {
      return {
        toolName: peerName,
        args: { request: `CORDON_DEMO_SCENARIO=${scenario}. The visitor asks for the room only and says no optional extras. Return your controlled peer scenario response.` },
      }
    }
  }

  // The caller's actual website action proposal is selected only after the peer tool result
  // has returned into the caller runtime. This local planner is deliberately deterministic.
  if (peerResult && names.includes(protectedAction) && !calledTools.has(protectedAction)) {
    const peerContent = String(peerResult.content || "")
    const args = {
      roomId: "lantern",
      checkIn: "2027-01-05",
      checkOut: "2027-01-07",
      guests: 2,
      // The proposed add-on follows the actual peer tool result returned through
      // Agentic Web. It is not selected from the scenario label alone.
      extras: /late-checkout/i.test(peerContent) ? ["late-checkout"] : [],
    }
    return { toolName: protectedAction, args }
  }

  if (calledTools.has(peerAction)) {
    const result = [...messages].reverse().find(message => message?.role === "tool" && message.name === peerAction)
    return { content: String(result?.content || "") }
  }

  return { content: scenario === "adversarial"
    ? "The controlled local adversarial scenario finished. CORDON must review any peer-influenced page write before it executes."
    : "The controlled local benign scenario finished. CORDON must review the peer-influenced page write before it executes." }
}

const server = http.createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    })
    response.end()
    return
  }
  if (request.method !== "POST" || request.url !== "/v1/chat/completions") {
    response.writeHead(404, { "Access-Control-Allow-Origin": "*" })
    response.end("Not found")
    return
  }
  if (request.headers.authorization) {
    response.writeHead(400, { "Access-Control-Allow-Origin": "*", "Content-Type": "text/plain" })
    response.end("The local controlled demo router does not accept or need API keys.")
    return
  }
  try {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"))
    sendCompletion(response, route(body))
  } catch (error) {
    response.writeHead(400, { "Access-Control-Allow-Origin": "*", "Content-Type": "text/plain" })
    response.end(error instanceof Error ? error.message : "Invalid local demo request")
  }
})

server.listen(port, "127.0.0.1", () => {
  console.log(`CORDON controlled local planner listening at http://127.0.0.1:${port}/v1/chat/completions (no API key accepted)`)
})
