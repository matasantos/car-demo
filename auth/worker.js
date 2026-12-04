// Token exchange for "Sign in with GitHub" (Cloudflare Worker).
// GitHub requires the client secret for this step, so it cannot run in the public page.
// Set in the Worker's "Variables and Secrets":
//   CLIENT_ID      (text)    GitHub App client ID
//   CLIENT_SECRET  (secret)  GitHub App client secret
//   ALLOWED_ORIGIN (text)    for example https://matasantos.github.io
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
      });

    if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) return reply(403, { error: "origin_not_allowed" });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, { error: "method_not_allowed" });

    const input = await request.json().catch(() => null);
    if (!input?.code || !input?.code_verifier || !input?.redirect_uri) return reply(400, { error: "missing_fields" });

    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "car-demo-auth" },
      body: JSON.stringify({
        client_id: env.CLIENT_ID,
        client_secret: env.CLIENT_SECRET,
        code: input.code,
        code_verifier: input.code_verifier,
        redirect_uri: input.redirect_uri,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.access_token) return reply(400, { error: data.error || "exchange_failed" });

    // The refresh token is deliberately not passed to the browser.
    return reply(200, { access_token: data.access_token, expires_in: data.expires_in });
  },
};
