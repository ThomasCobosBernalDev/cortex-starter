// Cortex on the Home Screen: how much of its limit each AI has used, when it resets, and what waits.
// 1 read of your own Cortex (your Supabase project): percents, reset times and counts. It changes nothing.
// Before use, HUB must hold the id of YOUR Supabase project named cortex. It shows the first 4 AIs on your team.
const HUB = "PUT_YOUR_PROJECT_ID_HERE", SQL = "with u as (select ai, win, jsonb_build_object('win', win, 'pct', round(pct::numeric), 'reset', to_char(resets_at at time zone 'utc','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')) j, updated_at from mc.ai_usage), d as (select a.ai, jsonb_build_object('win','day','pct', least(100, round(100.0 * coalesce((select sum(t.msgs) from mc.ai_tokens t where t.ai=a.ai and t.day=(now() at time zone mc.tz())::date),0) / a.day_cap)), 'reset', to_char((((now() at time zone mc.tz())::date + 1)::timestamp at time zone mc.tz()) at time zone 'utc','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')) j from mc.ais a where a.day_cap > 0) select jsonb_build_object( 'at', (select to_char(coalesce(min(u.updated_at), now()) at time zone 'utc','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') from u join mc.ais a on a.ai=u.ai where a.on_team and u.win <> '5h'), 'ais', (select jsonb_agg(jsonb_build_object('id',a.ai,'main',coalesce((select j from d where d.ai=a.ai),(select j from u where u.ai=a.ai and win='week'),(select j from u where u.ai=a.ai and win='month')),'five',(select j from u where u.ai=a.ai and win='5h')) order by a.sort) from mc.ais a where a.on_team), 'waiting', (select count(*) from mc.nodes where state='waiting' and coalesce(waiting_on,'you')='you' and coalesce(snooze_until, '-infinity') < now() and coalesce(waiting_since, updated_at) > now() - interval '3 days'), 'queued', (select count(*) from mc.ai_jobs where state='queued'), 'on', (select count(*) from mc.machines where updated_at > now() - interval '15 minutes'), 'computers', (select count(*) from mc.machines)) as r";
const HOUR = 3600000, NAMES = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", grok: "Grok", deepseek: "DeepSeek" };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = "#05050C", INK = "#F6F2FC", GRAY = "#F6F2FCB8", TRACK = "#F6F2FC24";
// Colors by pace: green has room to spare, yellow is on track, red burns too fast. A 5-hour limit is lavender, and red when it is used up.
const PACE = { slow: { c: "#3DF29A", d: "#12C480" }, good: { c: "#FFD84D", d: "#FFBE1A" }, fast: { c: "#FF6B5E", d: "#FF2B3D" }, five: { c: "#CDB4FF", d: "#9B6BFF" }, none: { c: GRAY, d: GRAY } };
const root = { padding: 20, ...FULL };
// The Space theme of the dashboard: near-black, a blue and a purple cloud, and crisp stars, the same ones at each render.
const SPACE = "#05050C", dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = (n, seed, r0, r1, w, h) => { const next = dice(seed), short = Math.min(w, h), d = []; for (let i = 0; i < n; i++) { const x = next(), y = next(), r = (r0 + (r1 - r0) * next() ** 3) / short; d.push(["M", x + r * short / w, y], ["A", x, y, r, 0, 360], ["Z"]); } return d; };
const cloud = (color, size, base, x, y, opacity) => Circle({ fill: { radial: [color, { color, opacity: 0 }], radius: base / 2 }, width: base, height: base, scale: size / base, offset: { x, y }, opacity });
const sky = (w, h) => { const base = Math.min(w, h), long = Math.max(w, h), n = k => Math.min(64, Math.round(k * w * h / 55000)), dots = (count, seed, r0, r1, color, opacity) => Path({ d: stars(count, seed, r0, r1, w, h), width: w, height: h, fill: color, opacity });
  // Bright stars with a soft halo stay in the margin, clear of the words.
  const big = [[w * 0.62, 8], [8, h * 0.44], [w * 0.3, h - 8], [w - 8, h * 0.7]];
  return ZStack({ width: w, height: h }, cloud("#2B2F8F", long * 1.05, base, -w * 0.26, -h * 0.36, 0.8), cloud("#5A1F8C", long * 1.1, base, -w * 0.1, h * 0.46, 0.8), w > 200 && cloud("#26357F", long * 0.7, base, w * 0.5, h * 0.25, 0.6),
    dots(n(40), 91, 0.35, 0.6, "#D9CCFF", 0.45), dots(n(18), 12, 0.4, 0.7, "#FFFFFF", 0.75), big.map(([x, y]) => ZStack({ offset: { x: x - w / 2, y: y - h / 2 } }, Circle({ fill: { radial: ["#C8BEFF80", "#C8BEFF00"], radius: 6 }, width: 12, height: 12 }), Circle({ fill: "#FFFFFF", width: 2, height: 2 })))); };
const space = (ctx, body) => ZStack({ fullBleed: true, padding: 0, containerBackground: { linear: ["#07071A", "#05050C", "#0C0518"], from: "topLeading", to: "bottomTrailing" }, tint: PACE.five.c, color: INK, lineGap: 3, ...FULL }, sky(ctx.width, ctx.height), body);
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 13, o = {}) => t(s, font, "regular", { color: GRAY, ...o });

const clock = (ctx, ms) => new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours !== 24, timeZone: ctx.timeZone }).format(new Date(ms));
const dayName = (ctx, ms) => new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: ctx.timeZone }).format(new Date(ms));
const sameDay = (ctx, a, b) => { const f = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }); return f.format(new Date(a)) === f.format(new Date(b)); };
const dateName = (ctx, ms) => new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric", timeZone: ctx.timeZone }).format(new Date(ms));
const at = (ctx, ms) => (sameDay(ctx, ms, ctx.now) ? clock(ctx, ms) : ms - ctx.now < 6 * 24 * HOUR ? dayName(ctx, ms) : dateName(ctx, ms));
const until = (ms, now) => { const h = (ms - now) / HOUR; return h < 1 ? Math.max(1, Math.round(h * 60)) + " min" : h < 24 ? Math.round(h) + " h" : Math.round(h / 24) + (Math.round(h / 24) === 1 ? " day" : " days"); };

// One limit as it stands now. After its reset the count starts again at 0.
const limit = (l, now) => (!l || typeof l.pct !== "number" ? null : l.reset && l.reset <= now ? { win: l.win, pct: 0, reset: null } : { win: l.win, pct: Math.min(100, Math.max(0, Math.round(l.pct))), reset: l.reset || null });
const people = ctx => (ctx.state.ais || []).map(a => { const main = limit(a.main, ctx.now), five = limit(a.five, ctx.now), out = [main, five].filter(l => l && l.pct >= 95);
  return { id: a.id, name: NAMES[a.id], main, five, out: out.length > 0 }; });
const LONG = { day: 24 * HOUR, week: 168 * HOUR, month: 720 * HOUR }, WORD = { day: "Day", week: "Week", month: "Month" };
const gone = (l, now) => (l?.reset ? Math.min(100, Math.max(0, 100 - (l.reset - now) / (LONG[l.win] || LONG.week) * 100)) : null);   // the % of the time that has passed
const pace = (l, now) => { const g = gone(l, now); if (g === null) return PACE.none; const ahead = l.pct - g;   // 8 points either way is on track. Near the end under 85% is slow
  return l.pct >= 95 ? (g >= 87 ? PACE.good : PACE.fast) : ahead >= 8 ? PACE.fast : ahead <= -8 || (g > 85.7 && l.pct < 85) ? PACE.slow : PACE.good; };
const pct = a => (a.main ? a.main.pct + "%" : "\u2013");
const armed = ctx => ctx.state.tapUntil > ctx.now;
const old = ctx => ctx.state.at > 0 && (ctx.state.byTap || ctx.now - ctx.state.at > 1.5 * HOUR);

// A glowing line: how much is used. The white mark is where an even pace would be by now.
const line = (l, p, w, h, g = null) => { const fill = l ? Math.max(Math.min(h, w * 0.09), w * l.pct / 100) : 0, on = !!l, dim = l?.pct ? 1 : 0.4, paint = { linear: [p.d, p.c], from: "leading", to: "trailing" };
  return ZStack({ align: "leading", width: w, height: h }, Capsule({ fill: TRACK, width: w, height: h }), on ? Capsule({ fill: p.c, width: fill, height: h, blur: h, opacity: 0.55 * dim }) : null, on ? Capsule({ fill: paint, width: fill, height: h, opacity: dim, accentable: true }) : null,
    g === null ? null : Capsule({ fill: "#FFFFFF", width: 3, height: h, offset: { x: Math.min(w - 3, w * g / 100) } })); };
// One meter: name and percent over its line, and in larger sizes a note under it.
const meter = (ctx, name, l, five, w, o = {}) => { const { h = 5, font = 13, under = null } = o, p = five ? (l && l.pct >= 95 ? PACE.fast : PACE.five) : pace(l, ctx.now);
  return VStack({ align: "leading", spacing: under ? 5 : 1, width: w }, HStack({ spacing: 4, height: under ? 18 : 15, maxWidth: "infinity" }, t(name, five ? 13 : font, "semibold", { ...LEFT, ...(five ? {} : { minScale: 0.8 }) }), t(l ? l.pct + "%" : "\u2013", font, "bold", { color: p.c, contentTransition: "numericText", fixedSize: true })),
    line(l, p, w, h, five ? null : gone(l, ctx.now)), under ? second(under, 13, { minScale: 0.8 }) : null); };
const rests = (ctx, l) => (l?.reset ? "Resets " + at(ctx, l.reset) : l ? "Fresh start" : "No reading");
// The meters of one AI, side by side in 1 row: its week, month or day, then the 5-hour limit.
const row = (ctx, a, W, o = {}) => { const third = (W - 24) / 3, note = o.notes;
  return HStack({ spacing: 12, align: "top" }, meter(ctx, a.name, a.main, false, a.five ? W - third - 12 : W, { ...o, under: note ? rests(ctx, a.main) : null }),
    a.five ? meter(ctx, "5 h", a.five, true, third, { ...o, under: note ? (a.five.reset ? (a.five.pct >= 95 ? "Back in " : "Resets in ") + until(a.five.reset, ctx.now) : "Fresh start") : null }) : null); };
const refresh = (ctx, width = 72) => Button({ action: "refresh" }, HStack({ width, height: 32, frameAlign: "topTrailing" }, armed(ctx) ? t("Tap again", 13, "semibold") : Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY })));
const load = ctx => Button({ action: "refresh" }, t(armed(ctx) ? "Tap again" : "Load", 15, "semibold", { color: GROUND, background: INK, clip: "capsule", width: 110, height: 36 }));
const age = (ctx, font = 13, o) => Text({ date: ctx.state.at, style: "relative", font, color: GRAY, lineLimit: 1, minScale: 0.7, ...o });
const ready = ais => ais.filter(a => a.main && !a.out).length;
const need = s => s.waiting + (s.waiting === 1 ? " needs you" : " need you"), queue = s => s.queued + (s.queued === 1 ? " job in line" : " jobs in line"), computers = s => s.on + " of " + s.computers + (s.computers === 1 ? " computer on" : " computers on");

const head = (ctx, ais, again = true) => { const n = ready(ais); return VStack({ spacing: 4, height: 58, maxWidth: "infinity", frameAlign: "top" },
  HStack({ spacing: 8, height: 34, align: "top", maxWidth: "infinity" }, t(n + (n === 1 ? " AI ready" : " AIs ready"), 28, "bold", { ...LEFT, contentTransition: "numericText", accentable: true }), again ? refresh(ctx) : null),
  HStack({ spacing: 8, maxWidth: "infinity" }, second(need(ctx.state) + " \u00B7 " + queue(ctx.state), 15, { ...LEFT, minScale: 0.75 }), old(ctx) ? age(ctx, 13, { width: 96, frameAlign: "trailing", textAlign: "trailing" }) : null)); };
// What frees up next, in order of time.
const resets = (ctx, n, rh) => { const all = people(ctx).flatMap(a => [[WORD[a.main?.win] || "Week", a.main], ["5-hour", a.five]].filter(([, l]) => l?.reset).map(([w, l]) => ({ name: a.name, w, ms: l.reset }))).sort((x, y) => x.ms - y.ms).slice(0, n);
  return VStack({ align: "leading", spacing: 0, maxWidth: "infinity" }, t("Next resets", 15, "semibold", { height: 28, frameAlign: "topLeading" }),
    all.length ? all.map(r => HStack({ spacing: 6, height: rh, maxWidth: "infinity" }, t(r.name, 15, "semibold", { width: 78, frameAlign: "leading" }), second(r.w, 15, LEFT), second(r.ms - ctx.now < 6 * 24 * HOUR ? (sameDay(ctx, r.ms, ctx.now) ? "" : dayName(ctx, r.ms) + " ") + clock(ctx, r.ms) : dateName(ctx, r.ms), 13, { fixedSize: true }), t(until(r.ms, ctx.now), 15, "semibold", { width: 60, frameAlign: "trailing" }))) : second("None ahead", 15)); };

{ const call = connector.call, json = t => { try { const x = typeof t === "string" ? JSON.parse(t) : t; return typeof x === "object" ? x : null; } catch {} }, inner = d => (d && Object.keys(d).join() === "result" ? json(d.result) : null); connector.call = async (tool, input) => { const r = await call(tool, input), d = inner(r.data) ?? json(r.text) ?? (r.text[0] === "{" ? json("[" + r.text.replace(/\}\s*\n\{/g, "},{") + "]") : null) ?? r.data; return { text: r.text, data: d?.result === null && Object.keys(d).length === 1 ? null : inner(d) ?? d }; }; }
const read = async (ctx, tool, input) => { const s = ctx.state; if (s.byTap && !ctx.isTap) return null; if (s.tapUntil > ctx.now) input = s.tapInput; try { const r = await connector.call(tool, input); if (s.tapInput && !s.tapUntil) s.byTap = s.tapInput = null; s.tapUntil = 0; return s.byTap && !r.text && !r.data ? null : r; } catch (e) { if (e.confirm) { s.tapUntil = ctx.now + 20000; s.tapInput = input; } else if (!e.message.endsWith("only in an action, after a tap")) throw e; s.byTap = true; return null; } };

widget = {
  layout: 2,
  initialState: { byTap: null, tapInput: null, tapUntil: 0, at: 0, ais: [], waiting: 0, queued: 0, on: 0, computers: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const r = await read(ctx, "execute_sql", { project_id: HUB, query: SQL });
    if (!r) return;
    const said = typeof r.data?.result === "string" ? r.data.result : r.text || "", rows = Array.isArray(r.data) ? r.data : JSON.parse((said.match(/\n(\[[\s\S]*\])\n<\/untrusted-data/) || [])[1] || "null");
    const d = rows?.[0]?.r, whole = v => (typeof v === "number" && v >= 0 ? Math.round(v) : 0), ms = v => (typeof v === "string" ? Date.parse(v) || 0 : 0);
    if (!Array.isArray(d?.ais) || !d.ais.length) throw new Error("Cortex sent no AI readings");
    const lim = l => (l && typeof l.pct === "number" ? { win: String(l.win || "week"), pct: l.pct, reset: ms(l.reset) } : null);
    ctx.state.ais = d.ais.filter(a => NAMES[a?.id]).slice(0, 4).map(a => ({ id: a.id, name: NAMES[a.id], main: lim(a.main), five: lim(a.five) }));
    Object.assign(ctx.state, { at: ms(d.at), waiting: whole(d.waiting), queued: whole(d.queued), on: whole(d.on), computers: whole(d.computers) });
  },
  // A new picture when a limit resets, and when the reading gets old.
  timeline(ctx) {
    const s = ctx.state, times = (s.ais || []).flatMap(a => [a.main?.reset, a.five?.reset]).concat(s.at ? s.at + 1.5 * HOUR + 1000 : 0, [1, 2, 3, 6, 12].map(h => ctx.now + h * HOUR));
    return [...new Set(times.filter(x => x > ctx.now && x < ctx.now + 24 * HOUR))].sort((a, b) => a - b).slice(0, 8).map(x => ({ at: x + 1000, state: {} })).concat(armed(ctx) ? { at: s.tapUntil, state: { tapUntil: 0 } } : []).sort((a, b) => a.at - b.at);
  },
  actions: { async refresh(ctx) { ctx.isTap = true; return widget.load(ctx); } },
  render: ctx => space(ctx, widget.body(ctx)),
  body(ctx) {
    const f = ctx.family, W = ctx.width - 40, ais = people(ctx), tall = 90 / Math.max(2, ais.length), col = { ...root, align: "leading", spacing: 0 };
    if (!ctx.state.ais.length) return VStack({ ...col, align: "center", spacing: 12 }, Icon("gauge", { font: 34, style: "duotone", color: INK, fill: PACE.five.c, label: "AI usage" }), t(ctx.loadError ? "No data now" : ctx.state.byTap ? "AI usage" : "Reading usage", 15, "semibold"), load(ctx));
    if (f === "small") return VStack(col, Button({ action: "refresh" }, HStack({ spacing: 4, height: 32, align: "top", maxWidth: "infinity" }, VStack({ align: "leading", spacing: 0, ...LEFT }, second("AI usage"), armed(ctx) ? t("Tap again", 13, "semibold") : old(ctx) ? age(ctx) : null), armed(ctx) ? null : Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY }))),
      ais.map(a => VStack({ height: tall, frameAlign: "bottom", maxWidth: "infinity" }, VStack({ align: "leading", spacing: 1 }, HStack({ spacing: 4, height: 15, ...LEFT }, t(a.name, 13, "bold", { color: pace(a.main, ctx.now).c }), t(pct(a), 13, "bold", { color: pace(a.main, ctx.now).c })), line(a.main, pace(a.main, ctx.now), W, ais.length < 4 ? 7 : 4, gone(a.main, ctx.now))))));
    if (f === "medium") return VStack(col, HStack({ spacing: 8, height: 32, align: "top", maxWidth: "infinity" }, t(need(ctx.state), 13, "semibold", LEFT), old(ctx) ? age(ctx, 13, { width: 90, frameAlign: "trailing", textAlign: "trailing" }) : null, refresh(ctx, armed(ctx) ? 64 : 32)),
      ais.map(a => VStack({ height: tall, frameAlign: "bottom", maxWidth: "infinity" }, row(ctx, a, W, { h: ais.length < 4 ? 7 : 4 }))));
    const rows = w => VStack({ align: "leading", spacing: f === "large" && ais.length === 3 ? 30 : 13, maxWidth: "infinity" }, ais.map(a => row(ctx, a, w, { h: 8, font: 15, notes: true })));
    if (f === "extraWide") { const w = (W - 32) / 2; return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 14, width: w }, head(ctx, ais, false), rows(w)),
      VStack({ align: "leading", spacing: 26, width: w }, HStack({ height: 32, maxWidth: "infinity" }, t(computers(ctx.state), 17, "semibold", LEFT), refresh(ctx)), resets(ctx, 6, 38))); }
    return VStack(col, head(ctx, ais), Spacer({ minLength: 0 }), rows(W), f === "large" && ais.length < 3 ? [Spacer({ minLength: 0 }), resets(ctx, 3, 28)] : null, f === "extraLarge" ? [Spacer({ minLength: 0 }), resets(ctx, 4, 28), second(computers(ctx.state), 15, { height: 24, frameAlign: "bottomLeading" })] : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const a = people(ctx)[0]; return Gauge({ value: a?.main ? a.main.pct : 0, max: 100, valueLabel: a ? pct(a) : "\u2013", label: "Claude used", style: "circularCapacity" }); },
    rectangular: ctx => { const word = a => Text((a.id === "chatgpt" ? "GPT" : a.name) + " " + pct(a), { font: 13, lineLimit: 1, minScale: 0.7, width: 71, frameAlign: "leading" }), all = people(ctx).map(word);
      return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("AI usage", { font: 15, weight: "semibold", lineLimit: 1 }), all.length ? null : Text("Not loaded yet", { font: 13 }), HStack({ spacing: 6 }, all.slice(0, 2)), all.length > 2 ? HStack({ spacing: 6 }, all.slice(2)) : null); },
    inline: ctx => { const all = people(ctx).slice(0, 2); return Text(all.length ? all.map(a => (a.id === "chatgpt" ? "GPT" : a.name) + " " + pct(a)).join(" \u00B7 ") : "AI usage"); },
  },
};
