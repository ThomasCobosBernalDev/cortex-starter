// Cortex starter: demo data and setup. Injected ahead of the dashboard's own script by tools/sanitize.py.
// Everything here is made up. No real person, project or device.
(function(){
  "use strict";
  var LS = function(k){ try { return localStorage.getItem(k) || ""; } catch(e){ return ""; } };
  var pid = LS("cx-pid"), wantDemo = LS("cx-demo") === "1" || !/^[a-z0-9]{20}$/.test(pid);
  if (wantDemo) document.documentElement.classList.add("cx-demo");
  if (!/^[a-z0-9]{20}$/.test(pid)) document.documentElement.classList.add("cx-nopid");
  var NOW = Date.now(), M = 60000, H = 3600000, DAY = 864e5;
  var iso = function(t){ return new Date(t).toISOString(); };
  var sec = function(t){ return Math.floor(t / 1000); };
  var month = iso(NOW).slice(0, 7);

  var projects = [
    {key:"cortex", name:"Cortex", color:"#4ee597", summary:"This dashboard and the AIs that report to it.", sort:1, home:"Claude app > Projects > Cortex"},
    {key:"podcast", name:"Podcast", color:"#b69cff", summary:"Weekly show: research, script, edit, publish.", sort:10, home:"Claude app > Projects > Podcast"},
    {key:"store", name:"Online store", color:"#ffb86b", summary:"Product listings, orders and ad reports.", sort:20, home:"Claude Code on the Mac Mini"},
    {key:"thesis", name:"Thesis", color:"#7cc4ff", summary:"Literature review and chapter drafts.", sort:30, home:"Claude app > Projects > Thesis"},
    {key:"home-lab", name:"Home lab", color:"#ff8fb1", summary:"Backups, media server and small automations.", sort:40, home:"Scripts on the Mac Mini"},
    {key:"budget", name:"Budget", color:"#9be37a", summary:"Monthly spending summary and bill reminders.", sort:50, home:"Claude app > Projects > Budget"}
  ].map(function(p){ return Object.assign({alias:null, flow:null, hidden:false, updated_at:iso(NOW - 5 * M)}, p); });
  projects[1].flow = {boxes:[
    {id:"you", t:"You pick a topic", d:"Claude app > Projects > Podcast", col:0, row:0, tag:"you"},
    {id:"res", t:"Research", d:"Claude gathers sources", col:1, row:0, tag:"claude", node:"research"},
    {id:"scr", t:"Script", d:"Draft for your review", col:2, row:0, tag:"claude", node:"script"},
    {id:"ok", t:"Looks good?", col:3, row:0, shape:"decision"},
    {id:"edit", t:"Audio cleanup", d:"Runs on the Mac Mini", col:4, row:0, tag:"mac", node:"edit"},
    {id:"pub", t:"Publish", d:"Fridays 9 AM", col:5, row:0, tag:"claude", node:"publish"}],
    arrows:[["you","res"],["res","scr"],["scr","ok"],["ok","edit","yes"],["ok","scr","fix"],["edit","pub"]]};

  function N(project, key, label, state, detail, o){
    o = o || {}; var age = (o.ago || 5) * M;
    var live = (state === "running" || state === "waiting" || state === "error") && age < 30 * M * (o.ttlx || 1);
    return Object.assign({project:project, key:key, label:label, kind:"step", place:"cloud", state:state, detail:detail, links:[], sort:50,
      schedule:null, next_run:null, model:null, waiting_on:null, waiting_since:null, snooze_until:null, parent:null, alias:null,
      where_at:null, via:null, live:live, stale:false, age_s:Math.round(age / 1000)}, o, {ago:undefined, ttlx:undefined});
  }
  var nodes = [
    N("cortex","main-chat","Main chat","running","Answering questions and handing out tasks",{ago:2, kind:"chat", model:"claude-opus-5-5", via:"app", sort:0}),
    N("cortex","helper","Mac helper","running","Sending Mac stats every 2 minutes",{ago:1, kind:"script", place:"mini", via:"script", ttlx:100}),
    N("podcast","research","Guest research","done","12 sources summarized",{ago:200, model:"claude-sonnet-5-5", via:"app", sort:10}),
    N("podcast","script","Episode 14 script","waiting","Draft ready, waiting on you to pick a title",{ago:12, waiting_on:"you", waiting_since:iso(NOW - 42 * M), where_at:"Claude app > Projects > Podcast > Episode 14", via:"app", model:"claude-opus-5-5", sort:20, links:["research"]}),
    N("podcast","edit","Audio cleanup","running","Removing filler words, 60% through",{ago:3, place:"mini", kind:"script", via:"code", model:"claude-sonnet-5-5", sort:30, links:["script"]}),
    N("podcast","publish","Publish","scheduled","Goes out Friday 9 AM",{ago:600, kind:"routine", schedule:"Fridays 9 AM", next_run:iso(NOW + 40 * H), sort:40, links:["edit"]}),
    N("store","listings","New listings","running","Writing 8 product descriptions",{ago:6, model:"claude-sonnet-5-5", via:"code", place:"macbook", sort:10}),
    N("store","ads","Ad report","error","Ads account sign-in expired",{ago:95, waiting_on:"you", waiting_since:iso(NOW - 95 * M), where_at:"Claude app > Projects > Store > Ad report", sort:20}),
    N("store","orders","Order check","scheduled","Every morning at 7",{ago:300, kind:"routine", schedule:"Daily 7 AM", next_run:iso(NOW + 9 * H), sort:30}),
    N("thesis","lit","Literature review","done","Chapter 2 sources sorted",{ago:1500, model:"claude-opus-5-5", sort:10}),
    N("thesis","ch3","Chapter 3 draft","waiting","Waiting on advisor feedback",{ago:2880, waiting_on:"advisor feedback", waiting_since:iso(NOW - 2880 * M), sort:20}),
    N("budget","summary","December summary","waiting","Ready for your review, 3 charges look unusual",{ago:8, waiting_on:"you", waiting_since:iso(NOW - 25 * M), where_at:"Claude app > Projects > Budget", sort:20}),
    N("home-lab","backup","Nightly backup","done","142 GB copied, no errors",{ago:480, place:"mini", kind:"script", via:"script", sort:10}),
    N("home-lab","media","Media scan","running","Indexing new files",{ago:1, place:"mini", kind:"script", via:"script", sort:20}),
    N("budget","summary","Monthly summary","scheduled","First of the month",{ago:900, kind:"routine", schedule:"1st of the month, 8 AM", next_run:iso(NOW + 9 * DAY), sort:10}),
    N("budget","bills","Bill reminders","done","3 bills due this week added to the calendar",{ago:720, sort:20})
  ];
  var events = [], eid = 400;
  function ev(agoMin, project, node, state, detail){ events.push({id:eid--, ts:iso(NOW - agoMin * M), project:project, node:node, state:state, detail:detail}); }
  ev(1,"home-lab","media","running","Indexing new files"); ev(2,"cortex","main-chat","running","Answering questions and handing out tasks");
  ev(3,"podcast","edit","running","Removing filler words, 60% through"); ev(6,"store","listings","running","Writing 8 product descriptions");
  ev(42,"podcast","script","waiting","Draft ready, waiting on you to pick a title"); ev(25,"budget","summary","waiting","Ready for your review, 3 charges look unusual"); ev(95,"store","ads","error","Ads account sign-in expired");
  ev(200,"podcast","research","done","12 sources summarized"); ev(480,"home-lab","backup","done","142 GB copied, no errors");
  ev(530,"home-lab","backup","running","Starting nightly backup"); ev(720,"budget","bills","done","3 bills due this week added to the calendar");
  ev(1500,"thesis","lit","done","Chapter 2 sources sorted"); ev(2880,"thesis","ch3","waiting","Waiting on advisor feedback");
  ev(3000,"store","orders","done","3 new orders logged"); ev(4300,"podcast","publish","done","Episode 13 is live");

  function wave(base, amp, seed){ var out = []; for (var i = 0; i < 144; i++){ var t = NOW - (143 - i) * 10 * M;
    var c = base + amp * Math.sin(i / 9 + seed) + amp * .5 * Math.sin(i / 2.7 + seed * 2);
    out.push([sec(t), +Math.max(1, Math.min(99, c)).toFixed(1), +Math.min(95, base + 30 + 6 * Math.sin(i / 20 + seed)).toFixed(1), +Math.max(0, c * .6).toFixed(1)]); } return out; }
  var machines = [
    {id:"mini", name:"Mac Mini", model:"Apple M4", cpu:31.5, gpu:22, mem_used_gb:15.1, mem_total_gb:24, mem_pct:63, disk_free_gb:412, disk_total_gb:994, disk_pct:58.6, thermal:"nominal", battery:null, uptime:"12 days",
     top:[{name:"Logic Pro", cpu:42.1, mem_gb:3.2},{name:"Claude", cpu:18.4, mem_gb:1.9},{name:"python3.12", cpu:12.2, mem_gb:0.8},{name:"Finder", cpu:1.1, mem_gb:0.2}],
     extra:{load:"3.1 2.8 2.6", cores:10, macos:"26.6"}, updated_at:iso(NOW - 40000), online:true, age_s:40},
    {id:"macbook", name:"MacBook Air", model:"Apple M3", cpu:9.2, gpu:4, mem_used_gb:9.4, mem_total_gb:16, mem_pct:58.7, disk_free_gb:188, disk_total_gb:494, disk_pct:61.9, thermal:"nominal", battery:"82%, on charger", uptime:"3 days",
     top:[{name:"Safari", cpu:6.2, mem_gb:1.4},{name:"Claude", cpu:3.3, mem_gb:1.1}], extra:{load:"1.2 1.1 1.0", cores:8, macos:"26.6"}, updated_at:iso(NOW - 70000), online:true, age_s:70}
  ];
  var models = [["claude-opus-5-5", .62], ["claude-sonnet-5-5", .3], ["claude-haiku-5-5", .08]];
  var upro = projects.slice(1).map(function(p, i){ var w = [.34, .26, .18, .14, .08][i];
    return {project:p.key, runs:Math.round(20 * w), updates:Math.round(80 * w), minutes:+(900 * w).toFixed(1), code_min:+(600 * w).toFixed(1), sessions:Math.round(30 * w),
      output:Math.round(3e6 * w), input:Math.round(14e6 * w), cache_read:Math.round(4e8 * w), share:w, est_pct:+(46 * w).toFixed(1), pct_per_run:.12,
      models:models.map(function(m){ return {model:m[0], agent:m[0] !== "claude-opus-5-5", input:Math.round(14e6 * w * m[1]), output:Math.round(3e6 * w * m[1]), minutes:+(600 * w * m[1]).toFixed(1)}; })}; });
  var readings = [[sec(NOW - 6 * DAY), 8], [sec(NOW - 5 * DAY), 15], [sec(NOW - 4 * DAY), 21], [sec(NOW - 2 * DAY), 37], [sec(NOW - 3 * H), 46]];
  var alltime = {days:48, fresh:1.4e8, input:9e6, since:iso(NOW - 48 * DAY).slice(0, 10), total:2.1e9, output:2.6e7, cache_read:1.9e9, cache_write:1.1e8,
    models:[{model:"claude-opus-5-5", total:1.4e9},{model:"claude-sonnet-5-5", total:5.6e8},{model:"claude-haiku-5-5", total:1.4e8}], machines:{mini:1.3e9, macbook:8e8}};
  var code = upro.map(function(u){ return {project:u.project, input:u.input, output:u.output, code_min:u.code_min, sessions:u.sessions, share:u.share}; });
  var reg = upro.map(function(u){ return {project:u.project, chats:Math.round(u.share * 12), share:u.share, est_pct:u.est_pct, machine:null, run_min:+(u.minutes - u.code_min).toFixed(1), code_min:u.code_min, sessions:u.sessions}; });
  var apiDays = []; for (var d = 13; d >= 0; d--) apiDays.push({d:iso(NOW - d * DAY).slice(0, 10), cost:+(0.6 + Math.abs(Math.sin(d)) * 1.8).toFixed(4), calls:40 + d * 3});
  var usage = {reading:{ts:iso(NOW - 3 * H), pct:46}, readings:readings, total_minutes:900, split:"activity", projects:upro,
    api:[{project:"store", model:"claude-sonnet-5-5", input:2.1e6, output:6.4e5, calls:610},{project:"podcast", model:"claude-haiku-5-5", input:4.2e5, output:1.1e5, calls:180}],
    alltime:alltime, code:code, reg:reg, reg_pct:46, reg_since:iso(NOW - 4 * DAY), duet:[], duet_src:"threads", duet_ts:null, credit:null, credits:[],
    api_hist:{days:apiDays, month:21.4, since:apiDays[0].d, total:21.4, last30:21.4, months:[{m:month, cost:21.4, calls:790}],
      sources:[{source:"store-bot", project:"store", model:"claude-sonnet-5-5", calls:610, tokens:2.7e6, cost:15.1, priced:true, note:null},{source:"podcast-notes", project:"podcast", model:"claude-haiku-5-5", calls:180, tokens:5.3e5, cost:6.3, priced:true, note:null}],
      unpriced:false, billed_through:iso(NOW - DAY).slice(0, 10)}};
  var snap = {now:iso(NOW), machines:machines, samples:{mini:wave(30, 12, 1), macbook:wave(10, 6, 2)}, projects:projects, nodes:nodes,
    notes:[{project:"podcast", key:"style", title:"Show style", body:"Friendly, under 40 minutes, one guest, chapters in the description.", links:[], updated_at:iso(NOW - 5 * DAY)},
           {project:"store", key:"voice", title:"Brand voice", body:"Short sentences, no hype words, always list materials and sizes.", links:[], updated_at:iso(NOW - 9 * DAY)},
           {project:"cortex", key:"start", title:"Start here", body:"Every AI runs select mc.brief(); before it starts and reports each real step with mc.report.", links:[], updated_at:iso(NOW - 12 * DAY)}],
    events:events, usage:usage,
    earnings:[{project:"store", period:month, source:"sales", amount:1240, note:null, updated_at:iso(NOW - DAY)},{project:"podcast", period:month, source:"sponsor", amount:300, note:null, updated_at:iso(NOW - 3 * DAY)}],
    alerts:"Online store: Ad report failed (Ads account sign-in expired)"};

  var arts = {synced:iso(NOW - 20 * M), items:[
    {slug:"demo-1", title:"Episode planner", url:"https://claude.ai/", kind:"page", desc:"Guests, dates and topics for the next 8 episodes", project:"podcast", pinned:true, updated:iso(NOW - 2 * H), opened:iso(NOW - H)},
    {slug:"demo-2", title:"Store price sheet", url:"https://claude.ai/", kind:"sheet", desc:"Costs, margins and prices", project:"store", pinned:false, updated:iso(NOW - DAY), opened:iso(NOW - 5 * H)},
    {slug:"demo-3", title:"Chapter 3 outline", url:"https://claude.ai/", kind:"doc", desc:"Sections and sources", project:"thesis", pinned:false, updated:iso(NOW - 2 * DAY), opened:iso(NOW - DAY)},
    {slug:"demo-4", title:"Monthly budget", url:"https://claude.ai/", kind:"sheet", desc:"Spending by category", project:"budget", pinned:false, updated:iso(NOW - 6 * DAY), opened:iso(NOW - 3 * DAY)},
    {slug:"demo-5", title:"Backup checklist", url:"https://claude.ai/", kind:"doc", desc:"What gets copied where", project:"home-lab", pinned:false, updated:iso(NOW - 9 * DAY), opened:null}]};
  var boards = {items:[
    {project:"podcast", title:"Podcast numbers", source:"", updated:iso(NOW - 2 * H), age_s:7200, data:{note:"", sections:[
      {type:"stats", title:"This month", items:[{label:"Episodes", value:"4", sub:"1 in edit"},{label:"Downloads", value:"18.2K", sub:"up 12%", tone:"good"},{label:"Avg. listen", value:"31 min"}]},
      {type:"flow", title:"Episode 14", steps:[{label:"Research", who:"Claude", state:"done"},{label:"Script", who:"Claude", state:"waiting", sub:"needs your title pick"},{label:"Edit", who:"Mac script", state:"idle"}]},
      {type:"list", title:"Up next", items:[{title:"Episode 15", sub:"Guest confirmed"},{title:"Episode 16", sub:"Finding a guest", tone:"warn"}]}]}},
    {project:"store", title:"Store pipeline", source:"", updated:iso(NOW - 5 * H), age_s:18000, data:{note:"", sections:[
      {type:"stats", title:"Today", items:[{label:"Orders", value:"3"},{label:"Listings live", value:"46"},{label:"Drafts", value:"8"}]},
      {type:"status", title:"Automations", items:[{label:"Order check", sub:"daily 7 AM", on:true},{label:"Ad report", sub:"sign-in expired", on:false}]}]}}]};
  var hist = (function(){ var days = [], runs = [];
    for (var i = 47; i >= 0; i--){ var dd = iso(NOW - i * DAY).slice(0, 10), f = .5 + .5 * Math.abs(Math.sin(i / 3));
      days.push([dd, "mini", "claude-opus-5-5", false, Math.round(4e5 * f), Math.round(3e7 * f), +(40 * f).toFixed(1), Math.round(60 * f), 2]);
      days.push([dd, "macbook", "claude-sonnet-5-5", true, Math.round(1.5e5 * f), Math.round(8e6 * f), +(15 * f).toFixed(1), Math.round(20 * f), 1]);
      ["podcast","store","home-lab"].forEach(function(p, j){ if ((i + j) % 2 === 0) runs.push([dd, p, 1 + (i + j) % 3]); }); }
    var rd = []; for (var k = 0; k < 7; k++) for (var w = 0; w < 4; w++) rd.push([sec(NOW - (27 - k * 4 - w) * DAY), Math.min(95, 6 + w * 18 + (k % 3) * 4)]);
    return {days:days, runs:runs, readings:rd.concat(readings), since:iso(NOW - 48 * DAY).slice(0, 10), bytes:3.2e6}; })();
  var weeks = []; for (var wk = 0; wk < 7; wk++) weeks.push({from:iso(NOW - (wk + 1) * 7 * DAY + 2 * DAY), to:iso(NOW - wk * 7 * DAY + 2 * DAY), pct:wk ? 40 + (wk * 7) % 45 : 46, duet:null, code_min:600 - wk * 40, updates:120 - wk * 9, current:wk === 0});
  var period = {period:{from:iso(NOW - 5 * DAY), to:iso(NOW), one_week:true}, api:usage.api, reg:reg, code:code, duet:[], credit:null, alltime:alltime, avg_pct:"46.0",
    credits:[], reading:usage.reading, reg_pct:46, duet_src:"threads", projects:upro, readings:readings, reg_since:usage.reg_since, duet_total:0, weeks_read:1};
  var vault = {now:iso(NOW), keys:[], last:iso(NOW - 2 * H), bytes:2.4e5, total:38, helper:"r2", folders:[{path:"~/Documents/AI", prefix:"work"}],
    files:[{p:"about/me.md", s:"open", u:iso(NOW - 3 * DAY), c:"# About me\n- Prefers short, plain answers.\n- Works on a podcast, an online store and a thesis."},
           {p:"rules/writing.md", s:"open", u:iso(NOW - 6 * DAY), c:"# Writing rules\n- Lead with the answer.\n- Short sentences, no jargon."},
           {p:"projects/podcast.md", s:"open", u:iso(NOW - 2 * H), c:"# Podcast\nRecords Mondays. Guest prep goes out 48 hours before."}],
    groups:[{k:"work/podcast", n:14, u:iso(NOW - 2 * H), b:88000},{k:"work/store", n:9, u:iso(NOW - DAY), b:52000},{k:"rules/style", n:4, u:iso(NOW - 6 * DAY), b:18000}]};
  var trig = {data:[]};

  var stripNodes = function(s){ var c = JSON.parse(JSON.stringify(s)); return c; };
  var allsum = {bills:[0,1,2,3].map(function(m){ return {day:iso(NOW - m * 30 * DAY).slice(0, 10), amount:100}; }), plan_paid:400, plan_since:iso(NOW - 90 * DAY).slice(0, 10),
    duet:0, duet_weeks:0, duet_since:null, api:58.7, api_since:iso(NOW - 75 * DAY).slice(0, 10),
    api_by:[{source:"store-bot", project:"store", cost:41.2, calls:1820, model:"claude-sonnet-5-5"}, {source:"podcast-notes", project:"podcast", cost:17.5, calls:540, model:"claude-haiku-5-5"}]};
  function answer(server, tool, input){
    if (server === "Claude Code Remote") return trig;
    var q = String((input && input.query) || "");
    if (/mc\.snapshot\(\)/.test(q)) return [{s:stripNodes(snap)}];
    if (/mc\.artifact_list/.test(q)) return [{s:arts}];
    if (/mc\.board_list/.test(q)) return [{s:boards}];
    if (/mc\.usage_history/.test(q)) return [{s:hist}];
    if (/mc\.alltime_summary/.test(q)) return [{s:JSON.stringify(allsum)}];
    if (/mc\.usage_weeks/.test(q)) return [{s:JSON.stringify(weeks)}];
    if (/mc\.usage_period/.test(q)) return [{s:JSON.stringify(period)}];
    if (/mc\.cortex_view/.test(q)) return [{v:vault}];
    return [{ok:true, demo:true}];
  }
  var demoMcp = {
    callTool:function(server, tool, input){ return new Promise(function(res){ setTimeout(function(){ res({payload:answer(server, tool, input)}); }, 120); }); },
    watchTool:function(server, tool, input, handler){ setTimeout(function(){ handler({type:"data", result:{payload:answer(server, tool, input), cache:{storedAt:Date.now()}}}); }, 150); return function(){}; },
    invalidate:function(){ return Promise.resolve(); },
    listTools:function(){ return Promise.resolve([]); }
  };
  window.CX_STARTER = {demo:wantDemo, pid:wantDemo ? "YOUR_PROJECT_ID" : pid, mcp:demoMcp, name:LS("cx-name")};
})();
