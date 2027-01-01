// Cortex quick capture: a phone Shortcut (or anything) sends a note, it lands as a To do card on your Cortex board.
// Lock: the k= key in the address must match your capture key (checked inside public.cortex_capture).
// Deploy as an Edge Function named cortex-capture with "Verify JWT" turned OFF (the k= key is the lock).
const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const u = new URL(req.url);
  let key = u.searchParams.get("k") || "";
  let text = u.searchParams.get("text") || "";
  let src = u.searchParams.get("src") || "phone";
  if (req.method === "POST") {
    const raw = await req.text();
    try { const j = JSON.parse(raw); if (j && typeof j === "object") { text = j.text ?? j.note ?? text; key = j.k ?? key; src = j.src ?? src; } else if (raw.trim()) text = String(j); }
    catch { if (raw.trim()) text = raw; }
  }
  text = String(text || "").trim();
  if (!key || !text) return new Response(JSON.stringify({ ok: false, error: "Send text and the key." }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  const r = await fetch(`${URL_}/rest/v1/rpc/cortex_capture`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: key, p_text: text.slice(0, 2000), p_src: String(src).slice(0, 20) }) });
  const out = r.ok ? await r.json() : { ok: false, error: "Cortex is not reachable right now." };
  const msg = out && out.ok ? "Saved to Cortex" : "Not saved: " + ((out && out.error) || "error");
  return new Response(msg, { status: out && out.ok ? 200 : 403, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8" } });
});
