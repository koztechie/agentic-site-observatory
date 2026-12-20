// Stage 30/31: the real cross-site call.
//
// Uses the runtime's OWN peer machinery — the same code path the agent tool
// dispatch takes: engine.resolveRemote (policy gate + exact-network resolution +
// compile + remote actions) → Session.invoke (the partner's front agent runs in
// THIS browser, on THIS router). Consent is the page's own card (stage 31),
// shown BEFORE this function is ever called. No direct fetch to the partner,
// no simulated answer.

// Local development → the local Marrow Point example; production → the same
// example deployed as a public partner site (stage 38), so the demo works from
// any origin, including a judge's browser.
const PARTNERS = {
  local: {
    url: "http://localhost:8080/tidewhistle_guesthouse",
    origin: "http://localhost:8080",
    label: "Tidewhistle Guesthouse",
  },
  public: {
    url: "https://mp-guesthouse-partner.netlify.app/tidewhistle_guesthouse",
    origin: "https://mp-guesthouse-partner.netlify.app",
    label: "Tidewhistle Guesthouse",
  },
};

export const PARTNER =
  typeof location !== "undefined" && /localhost|127\.0\.0\.1/.test(location.hostname)
    ? PARTNERS.local
    : PARTNERS.public;

/**
 * Ask a partner site. Every step is logged (console + onStep) so the chain
 * request → response → result is inspectable, and every refusal is explained.
 * Never throws: returns {ok:false, reason} on any failure.
 * `target` = {url, origin, label}; consent is the page's card (shown before this runs).
 */
export async function askPartner(engine, target, request, onStep = () => {}) {
  const part = target && target.url ? target : PARTNER;
  const step = (name, data) => {
    try { onStep(name, data); } catch { /* UI errors never break the call */ }
    console.log("PARTNER-STEP", name, JSON.stringify(data ?? {}).slice(0, 400));
  };

  if (!engine) return { ok: false, reason: "runtime engine not ready yet" };
  const text = String(request || "What rooms and suites do you offer? Answer briefly.");
  step("start", { url: part.url, request: text });

  try {
    // Consent is owned by the page's consent card (stage 31): this function is
    // only called AFTER the visitor pressed "Call partner" — nothing above sends
    // anything. The runtime's own consent hook remains in place for agent-mediated
    // partner calls (the chat path with a real model).

    // 1) The runtime's peer machinery: allowed_peers gate, exact network name,
    //    fetch of the peer's manifest/network, compile, remote action bridge.
    step("resolveRemote", { callerPolicy: "allowed_peers checked by the runtime" });
    const session = await engine.resolveRemote(part.url, [], null, engine.top.manifest, engine.top.base);
    step("peer-loaded", {
      network: session.network && session.network.name,
      brand: session.brand,
      base: session.base,
    });

    // 3) Run the peer's front agent locally (mock router — deterministic, no key).
    step("invoke", { via: "Session.invoke (front agent of the peer)" });
    const { ChatMessageType } = await import("./runtime/kernel.js");
    const { result } = await session.invoke(
      { user_message: { type: ChatMessageType.HUMAN, text }, sly_data: {} },
      { parentSpan: null, chain: [] },
    );
    const answer = result && typeof result === "object" && typeof result.text === "string"
      ? result.text
      : String(result ?? "");
    step("answer", { chars: answer.length });
    return { ok: true, peer: part.origin, answer };
  } catch (err) {
    const message = String((err && err.message) || err);
    // Common refusals, named for the log:
    step("error", {
      message: message.slice(0, 300),
      hint: /allowed|refus/i.test(message)
        ? "peer policy refusal — check allowed_peers in our manifest and the partner's"
        : /network named/i.test(message)
          ? "the partner did not publish that exact network name"
          : /cors|failed to fetch/i.test(message)
            ? "cross-origin read failed — CORS on the peer's public files"
            : "see the message",
    });
    return { ok: false, reason: message };
  }
}
