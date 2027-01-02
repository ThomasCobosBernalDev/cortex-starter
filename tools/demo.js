// Cortex starter: demo data and setup. This is already inside index.html.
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
  var month = new Date(NOW).getFullYear() + "-" + ("0" + (new Date(NOW).getMonth() + 1)).slice(-2);

  var projects = [
    {key:"cortex", name:"Cortex", color:"#4ee597", summary:"This dashboard and the AIs that report to it.", sort:1, home:"Claude app > Projects > Cortex"},
    {key:"podcast", name:"Podcast", color:"#b69cff", summary:"Weekly show: research, script, edit, publish.", sort:10, home:"ChatGPT > Projects > Podcast"},
    {key:"store", name:"Online store", color:"#ffb86b", summary:"Product listings, orders and ad reports.", sort:20, home:"Claude Code on the Mac Mini"},
    {key:"thesis", name:"Thesis", color:"#7cc4ff", summary:"Literature review and chapter drafts.", sort:30, home:"Claude app > Projects > Thesis"},
    {key:"home-lab", name:"Home lab", color:"#ff8fb1", summary:"Backups, media server and small automations.", sort:40, home:"Scripts on the Mac Mini"},
    {key:"budget", name:"Budget", color:"#9be37a", summary:"Monthly spending summary and bill reminders.", sort:50, home:"Claude app > Projects > Budget"},
    {key:"video", name:"Cooking channel", color:"#ff7a59", summary:"Two recipe videos a week, from idea to upload.", sort:12, home:"Claude Code on the Mac Mini"},
    {key:"game", name:"Puzzle game", color:"#4fd8e8", summary:"A small phone game: levels, art and playtests.", sort:14, home:"Claude Code on the MacBook"},
    {key:"studio", name:"Photo studio", color:"#f2c94c", summary:"Bookings, client galleries and invoices.", sort:22, home:"Claude app > Projects > Photo studio"},
    {key:"newsletter", name:"Newsletter", color:"#6f9bff", summary:"Sunday issue: links, one essay, one chart.", sort:24, home:"Grok > Projects > Newsletter"},
    {key:"novel", name:"Novel", color:"#e58cff", summary:"Second draft, one chapter at a time.", sort:32, home:"Claude app > Projects > Novel"},
    {key:"travel", name:"Japan trip", color:"#ff9ecb", summary:"Route, bookings and a day by day plan.", sort:44, home:"Gemini app > Japan trip"},
    {key:"spanish", name:"Learning Spanish", color:"#5fe0b0", summary:"Daily practice, word lists and progress.", sort:46, home:"ChatGPT > Projects > Learning Spanish"},
    {key:"garden", name:"Garden", color:"#b7e36a", summary:"Planting calendar and watering schedule.", sort:48, home:"Scripts on the Mac Mini"}
  ].map(function(p){ return Object.assign({alias:null, flow:null, hidden:false, updated_at:iso(NOW - 5 * M)}, p); });
  var B = function(id, t, d, col, row, tag, o){ return Object.assign({id:id, t:t, d:d, col:col, row:row, tag:tag}, o || {}); };
  var E = function(from, to, label, o){ return Object.assign({from:from, to:to, label:label || ""}, o || {}); };
  var byKey = {}; projects.forEach(function(p){ byKey[p.key] = p; });
  byKey.podcast.flow = {sections:[{row:0, t:"Make the episode"}, {row:2, t:"Send it everywhere"}], boxes:[
    B("you", "You pick a topic", "One line is enough", 0, 0, "you"),
    B("res", "Research", "12 sources, each one checked", 1, 0, "claude", {node:"research"}),
    B("scr", "Script", "Draft with chapter times", 2, 0, "claude", {node:"script"}),
    B("ok", "Looks good?", "", 3, 0, "you", {shape:"decision"}),
    B("edit", "Audio cleanup", "Filler words and noise", 4, 0, "mac", {node:"edit"}),
    B("fix", "Rewrite notes", "Your comments become edits", 3, 1, "claude"),
    B("pub", "Publish", "Show goes live", 4, 2, "service", {node:"publish"}),
    B("clips", "Short clips", "5 best moments, captioned", 3, 2, "ai", {node:"clips"}),
    B("mail", "Newsletter blurb", "Goes in Sunday's issue", 2, 2, "claude"),
    B("num", "Numbers", "Downloads back to the board", 1, 2, "data")],
    edges:[E("you","res"), E("res","scr"), E("scr","ok"), E("ok","edit","yes",{tone:"green"}), E("ok","fix","change it",{tone:"amber"}), E("fix","scr","",{exit:"l", enter:"b"}), E("edit","pub"), E("pub","clips"), E("clips","mail"), E("mail","num")]};
  byKey.store.flow = {sections:[{row:0, t:"Every morning"}], boxes:[
    B("sch", "7 AM check", "Orders, stock and ads", 0, 0, "schedule", {node:"orders"}),
    B("sort", "Sort the work", "Claude decides who does what", 2, 0, "claude", {node:"sort"}),
    B("ord", "Pack list", "184 orders grouped by shelf", 0, 1, "mac", {node:"pack"}),
    B("list", "New listings", "Photos in, descriptions out", 1, 1, "claude", {node:"listings"}),
    B("ads", "Ad report", "Which ads paid for themselves", 2, 1, "ai", {node:"ads"}),
    B("sup", "Customer replies", "Drafts only, never sent alone", 3, 1, "ai", {node:"replies"}),
    B("soc", "Social posts", "3 posts from today's best seller", 4, 1, "claude", {node:"social"}),
    B("low", "Stock low?", "", 0, 2, "", {shape:"decision"}),
    B("chk", "Price check", "Margin over 40%", 1, 2, "data"),
    B("cut", "Worth it?", "", 2, 2, "you", {shape:"decision"}),
    B("send", "You press send", "One tap per reply", 3, 2, "you"),
    B("yes", "Good to post?", "", 4, 2, "you", {shape:"decision"}),
    B("re", "Reorder", "Order form filled in for you", 0, 3, "claude"),
    B("live", "Listing live", "On the store in a minute", 1, 3, "service"),
    B("stop", "Pause the ad", "Money moves to the winner", 2, 3, "service"),
    B("sum", "Evening summary", "One message, five lines", 3, 3, "claude", {node:"summary"}),
    B("post", "Scheduled", "Goes out at the busiest hour", 4, 3, "schedule")],
    edges:[E("sort","soc"), E("soc","yes"), E("yes","post","yes",{tone:"green"}), E("sch","sort"), E("sort","ord"), E("sort","list"), E("sort","ads"), E("sort","sup"), E("ord","low"), E("low","re","yes",{tone:"amber"}), E("list","chk"), E("chk","live","pass",{tone:"green"}), E("ads","cut"), E("cut","stop","no",{tone:"red"}), E("sup","send"), E("send","sum")]};
  byKey.video.flow = {sections:[{row:0, t:"Plan"}, {row:1, t:"Film and edit"}, {row:3, t:"Post"}], boxes:[
    B("idea", "Trend scan", "What people cook this week", 0, 0, "ai", {node:"trends"}),
    B("pick", "Pick the recipe", "", 1, 0, "you", {shape:"decision"}),
    B("shot", "Shot list", "Every angle, in order", 2, 0, "claude", {node:"shots"}),
    B("film", "You cook and film", "Drop the clips in one folder", 3, 0, "you"),
    B("cut", "Rough cut", "Best take of every step", 3, 1, "mac", {node:"cut"}),
    B("cap", "Captions", "English and Spanish", 2, 1, "ai", {node:"captions"}),
    B("mus", "Music and sound", "Levels matched to the voice", 3, 2, "mac"),
    B("thumb", "Thumbnails", "4 options to choose from", 2, 2, "ai"),
    B("qa", "Final check", "Sound, text, timing", 1, 2, "claude"),
    B("yt", "Long video", "Tuesdays 5 PM", 0, 3, "service", {node:"upload"}),
    B("sh", "Three shorts", "Cut from the same video", 1, 3, "service"),
    B("blog", "Recipe page", "With a print button", 2, 3, "page")],
    edges:[E("idea","pick"), E("pick","shot"), E("shot","film"), E("film","cut"), E("cut","cap"), E("cut","mus"), E("cap","thumb"), E("mus","thumb"), E("thumb","qa"), E("qa","yt","pass",{tone:"green"}), E("qa","sh"), E("qa","blog")]};

  function at(h, dow){ var d = new Date(NOW); d.setHours(Math.floor(h), Math.round(h % 1 * 60), 0, 0); while (d.getTime() <= NOW || (dow != null && d.getDay() !== dow)) d.setDate(d.getDate() + 1); return d.toISOString(); }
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
    N("podcast","script","Episode 14 script","waiting","Draft ready, waiting on you to pick a title",{ago:12, waiting_on:"you", waiting_since:iso(NOW - 42 * M), where_at:"ChatGPT > Projects > Podcast > Episode 14", via:"app", model:"claude-opus-5-5", sort:20, links:["research"]}),
    N("podcast","edit","Audio cleanup","running","Removing filler words, 60% through",{ago:3, place:"mini", kind:"script", via:"code", model:"claude-sonnet-5-5", sort:30, links:["script"]}),
    N("podcast","publish","Publish","scheduled","Goes out Friday 9 AM",{ago:600, kind:"routine", schedule:"Fridays 9 AM", next_run:at(9, 5), sort:40, links:["edit"]}),
    N("store","listings","New listings","running","Writing 48 product descriptions",{ago:6, model:"claude-sonnet-5-5", via:"code", place:"macbook", sort:10}),
    N("store","ads","Ad report","error","Ads account sign-in expired",{ago:95, waiting_on:"you", waiting_since:iso(NOW - 95 * M), where_at:"Claude app > Projects > Store > Ad report", sort:20}),
    N("store","orders","Order check","scheduled","Every morning at 7",{ago:300, kind:"routine", schedule:"Daily 7 AM", next_run:at(7), sort:30}),
    N("thesis","lit","Literature review","done","Chapter 2 sources sorted",{ago:1500, model:"claude-opus-5-5", sort:10}),
    N("thesis","ch3","Chapter 3 draft","waiting","Waiting on advisor feedback",{ago:2880, waiting_on:"advisor feedback", waiting_since:iso(NOW - 2880 * M), sort:20}),
    N("budget","summary","December summary","waiting","Ready for your review, 3 charges look unusual",{ago:8, waiting_on:"you", waiting_since:iso(NOW - 25 * M), where_at:"Claude app > Projects > Budget", sort:20}),
    N("home-lab","backup","Nightly backup","done","1.4 TB copied, no errors",{ago:480, place:"mini", kind:"script", via:"script", sort:10}),
    N("home-lab","media","Media scan","running","Indexing new files",{ago:1, place:"mini", kind:"script", via:"script", sort:20}),
    N("budget","summary","Monthly summary","scheduled","First of the month",{ago:900, kind:"routine", schedule:"1st of the month, 8 AM", next_run:(function(){ var d = new Date(NOW); return new Date(d.getFullYear(), d.getMonth() + 1, 1, 8).toISOString(); })(), sort:10}),
    N("podcast","clips","Short clips","done","5 clips ready to post",{ago:260, model:"claude-sonnet-5-5", sort:50}),
    N("store","sort","Sort the work","done","4 jobs handed out",{ago:240, model:"claude-opus-5-5", sort:5}),
    N("store","pack","Pack list","done","184 orders grouped",{ago:230, place:"mini", kind:"script", via:"script", sort:12}),
    N("store","social","Social posts","done","3 posts drafted",{ago:220, model:"claude-sonnet-5-5", sort:28}),
    N("store","replies","Customer replies","running","26 drafts written, 9 to go",{ago:2, model:"claude-haiku-5-5", sort:25}),
    N("video","trends","Trend scan","done","38 ideas, 6 worth filming",{ago:310, model:"claude-sonnet-5-5", sort:10}),
    N("video","shots","Shot list","done","22 shots for one-pan lasagna",{ago:280, model:"claude-opus-5-5", sort:20}),
    N("video","cut","Rough cut","running","Scene 9 of 14",{ago:1, place:"mini", kind:"script", via:"code", model:"claude-sonnet-5-5", sort:30}),
    N("video","captions","Captions","running","Spanish track, 70% done",{ago:4, model:"claude-haiku-5-5", sort:40}),
    N("video","upload","Upload","scheduled","Long video goes up at 5 PM",{ago:900, kind:"routine", schedule:"Tuesdays 5 PM", next_run:at(17, 2), sort:50}),
    N("game","levels","Level builder","running","Testing level 86 of 120",{ago:3, place:"macbook", kind:"script", via:"code", model:"claude-opus-5-5", sort:10}),
    N("game","tests","Nightly playtest","scheduled","500 test games a night",{ago:500, kind:"routine", schedule:"Daily 2 AM", next_run:at(2), sort:20}),
    N("studio","gallery","Client gallery","running","Sorting 1,240 photos",{ago:5, model:"claude-sonnet-5-5", sort:10}),
    N("studio","invoices","Invoices","scheduled","Every Monday at 9",{ago:1200, kind:"routine", schedule:"Mondays 9 AM", next_run:at(9, 1), sort:20}),
    N("newsletter","issue","Issue 52","running","Picking the 7 best links",{ago:7, model:"claude-opus-5-5", sort:10}),
    N("newsletter","send","Sunday send","scheduled","12,480 readers",{ago:1300, kind:"routine", schedule:"Sundays 8 AM", next_run:at(8, 0), sort:20}),
    N("novel","ch","Chapter 18 notes","done","Plot holes marked, 4 found",{ago:620, model:"claude-opus-5-5", sort:10}),
    N("travel","route","Route plan","done","14 days, 6 cities",{ago:1400, model:"claude-sonnet-5-5", sort:10}),
    N("travel","fares","Fare watch","scheduled","Checks prices twice a day",{ago:200, kind:"routine", schedule:"Daily 8 AM and 8 PM", next_run:[at(8), at(20)].sort()[0], sort:20}),
    N("spanish","words","Word list","scheduled","20 new words each morning",{ago:400, kind:"routine", schedule:"Daily 6:30 AM", next_run:at(6.5), sort:10}),
    N("garden","water","Watering","scheduled","Skips days when it rains",{ago:350, kind:"routine", schedule:"Daily 6 AM", next_run:at(6), sort:10}),
    N("budget","bills","Bill reminders","done","3 bills due this week added to the calendar",{ago:720, sort:20})
  ];
  var events = [], eid = 400;
  function ev(agoMin, project, node, state, detail){ events.push({id:eid--, ts:iso(NOW - agoMin * M), project:project, node:node, state:state, detail:detail}); }
  ev(1,"home-lab","media","running","Indexing new files"); ev(2,"cortex","main-chat","running","Answering questions and handing out tasks");
  ev(3,"podcast","edit","running","Removing filler words, 60% through"); ev(6,"store","listings","running","Writing 48 product descriptions");
  ev(42,"podcast","script","waiting","Draft ready, waiting on you to pick a title"); ev(25,"budget","summary","waiting","Ready for your review, 3 charges look unusual"); ev(95,"store","ads","error","Ads account sign-in expired");
  ev(200,"podcast","research","done","12 sources summarized"); ev(480,"home-lab","backup","done","1.4 TB copied, no errors");
  ev(530,"home-lab","backup","running","Starting nightly backup"); ev(720,"budget","bills","done","3 bills due this week added to the calendar");
  ev(1500,"thesis","lit","done","Chapter 2 sources sorted"); ev(2880,"thesis","ch3","waiting","Waiting on advisor feedback");
  ev(3000,"store","orders","done","184 new orders logged"); ev(4300,"podcast","publish","done","Episode 13 is live");

  ev(1,"video","cut","running","Scene 9 of 14"); ev(3,"game","levels","running","Testing level 86 of 120"); ev(5,"studio","gallery","running","Sorting 1,240 photos");
  ev(230,"store","pack","done","184 orders grouped"); ev(260,"podcast","clips","done","5 clips ready to post"); ev(280,"video","shots","done","22 shots for one-pan lasagna"); ev(620,"novel","ch","done","Plot holes marked, 4 found");
  events.sort(function(a, b){ return a.ts < b.ts ? 1 : -1; }); events.forEach(function(e, i){ e.id = 400 - i; });

  function wave(base, amp, seed){ var out = []; for (var i = 0; i < 144; i++){ var t = NOW - (143 - i) * 10 * M;
    var c = base + amp * Math.sin(i / 9 + seed) + amp * .5 * Math.sin(i / 2.7 + seed * 2);
    out.push([sec(t), +Math.max(1, Math.min(99, c)).toFixed(1), +Math.min(95, base + 30 + 6 * Math.sin(i / 20 + seed)).toFixed(1), +Math.max(0, c * .6).toFixed(1)]); } return out; }
  var machines = [
    {id:"mini", name:"Mac Mini", model:"Apple M4 Pro", cpu:64.5, gpu:71, mem_used_gb:49.9, mem_total_gb:64, mem_pct:78, disk_free_gb:812, disk_total_gb:1995, disk_pct:59.3, thermal:"nominal", battery:null, uptime:"12 days",
     top:[{name:"Logic Pro", cpu:42.1, mem_gb:3.2},{name:"Claude", cpu:18.4, mem_gb:1.9},{name:"python3.12", cpu:12.2, mem_gb:0.8},{name:"Finder", cpu:1.1, mem_gb:0.2}],
     extra:{load:"3.1 2.8 2.6", cores:10, macos:"26.6"}, updated_at:iso(NOW - 40000), online:true, age_s:40},
    {id:"macbook", name:"MacBook Air", model:"Apple M3", cpu:38.2, gpu:29, mem_used_gb:9.4, mem_total_gb:16, mem_pct:58.7, disk_free_gb:188, disk_total_gb:494, disk_pct:61.9, thermal:"nominal", battery:"82%, on charger", uptime:"3 days",
     top:[{name:"Safari", cpu:6.2, mem_gb:1.4},{name:"Claude", cpu:3.3, mem_gb:1.1}], extra:{load:"1.2 1.1 1.0", cores:8, macos:"26.6"}, updated_at:iso(NOW - 70000), online:true, age_s:70}
  ];
  var models = [["claude-opus-5-5", .62], ["claude-sonnet-5-5", .3], ["claude-haiku-5-5", .08]];
  var upro = projects.slice(1).map(function(p, i){ var w = ([.2, .16, .13, .11, .09, .08, .06, .05, .04, .03, .02, .02, .01][i] || .01);
    return {project:p.key, runs:Math.round(240 * w), updates:Math.round(960 * w), minutes:+(4200 * w).toFixed(1), code_min:+(3100 * w).toFixed(1), sessions:Math.round(260 * w),
      output:Math.round(2.4e7 * w), input:Math.round(1.1e8 * w), cache_read:Math.round(3.6e9 * w), share:w, est_pct:+(83 * w).toFixed(1), pct_per_run:.12,
      models:models.map(function(m){ return {model:m[0], agent:m[0] !== "claude-opus-5-5", input:Math.round(1.1e8 * w * m[1]), output:Math.round(2.4e7 * w * m[1]), minutes:+(3100 * w * m[1]).toFixed(1)}; })}; });
  var readings = [[sec(NOW - 6 * DAY), 14], [sec(NOW - 5 * DAY), 27], [sec(NOW - 4 * DAY), 41], [sec(NOW - 2 * DAY), 66], [sec(NOW - 3 * H), 83]];
  var alltime = {days:212, fresh:4.1e9, input:3.2e8, since:iso(NOW - 212 * DAY).slice(0, 10), total:6.84e10, output:7.9e8, cache_read:6.43e10, cache_write:3.0e9,
    models:[{model:"claude-opus-5-5", total:4.5e10},{model:"claude-sonnet-5-5", total:1.9e10},{model:"claude-haiku-5-5", total:4.4e9}], machines:{mini:4.7e10, macbook:2.14e10}};
  var code = upro.map(function(u){ return {project:u.project, input:u.input, output:u.output, code_min:u.code_min, sessions:u.sessions, share:u.share}; });
  var reg = upro.map(function(u){ return {project:u.project, chats:Math.round(u.share * 12), share:u.share, est_pct:u.est_pct, machine:null, run_min:+(u.minutes - u.code_min).toFixed(1), code_min:u.code_min, sessions:u.sessions}; });
  var apiDays = []; for (var d = 13; d >= 0; d--) apiDays.push({d:iso(NOW - d * DAY).slice(0, 10), cost:+(0.6 + Math.abs(Math.sin(d)) * 1.8).toFixed(4), calls:40 + d * 3});
  var usage = {reading:{ts:iso(NOW - 3 * H), pct:83}, readings:readings, total_minutes:4200, split:"activity", projects:upro,
    api:[{project:"store", model:"claude-sonnet-5-5", input:2.1e6, output:6.4e5, calls:610},{project:"podcast", model:"claude-haiku-5-5", input:4.2e5, output:1.1e5, calls:180}],
    alltime:alltime, code:code, reg:reg, reg_pct:83, reg_since:iso(NOW - 7 * DAY + 13 * H), duet:[], duet_src:"threads", duet_ts:null, credit:null, credits:[],
    api_hist:{days:apiDays, month:21.4, since:apiDays[0].d, total:21.4, last30:21.4, months:[{m:month, cost:21.4, calls:790}],
      sources:[{source:"store-bot", project:"store", model:"claude-sonnet-5-5", calls:610, tokens:2.7e6, cost:15.1, priced:true, note:null},{source:"podcast-notes", project:"podcast", model:"claude-haiku-5-5", calls:180, tokens:5.3e5, cost:6.3, priced:true, note:null}],
      unpriced:false, billed_through:iso(NOW - DAY).slice(0, 10)}};
  var snap = {now:iso(NOW), machines:machines, samples:{mini:wave(60, 18, 1), macbook:wave(34, 14, 2)}, projects:projects, nodes:nodes,
    notes:[{project:"podcast", key:"style", title:"Show style", body:"Friendly, under 40 minutes, one guest, chapters in the description.", links:[], updated_at:iso(NOW - 5 * DAY)},
           {project:"store", key:"voice", title:"Brand voice", body:"Short sentences, no hype words, always list materials and sizes.", links:[], updated_at:iso(NOW - 9 * DAY)},
           {project:"cortex", key:"start", title:"Start here", body:"Every AI runs select mc.brief(); before it starts and reports each real step with mc.report.", links:[], updated_at:iso(NOW - 12 * DAY)}],
    events:events, usage:usage,
    earnings:[{project:"store", period:month, source:"sales", amount:14820, note:null, updated_at:iso(NOW - DAY)},{project:"podcast", period:month, source:"sponsor", amount:3200, note:null, updated_at:iso(NOW - 3 * DAY)},{project:"video", period:month, source:"ads", amount:4650, note:null, updated_at:iso(NOW - 2 * DAY)},{project:"studio", period:month, source:"bookings", amount:6400, note:null, updated_at:iso(NOW - 4 * DAY)}],
    alerts:"Online store: Ad report failed (Ads account sign-in expired)"};

  var arts = {synced:iso(NOW - 20 * M), items:[
    {slug:"demo-1", title:"Episode planner", url:"https://claude.ai/", kind:"page", desc:"Guests, dates and topics for the next 8 episodes", project:"podcast", pinned:true, updated:iso(NOW - 2 * H), opened:iso(NOW - H)},
    {slug:"demo-2", title:"Store price sheet", url:"https://claude.ai/", kind:"sheet", desc:"Costs, margins and prices", project:"store", pinned:false, updated:iso(NOW - DAY), opened:iso(NOW - 5 * H)},
    {slug:"demo-3", title:"Chapter 3 outline", url:"https://claude.ai/", kind:"doc", desc:"Sections and sources", project:"thesis", pinned:false, updated:iso(NOW - 2 * DAY), opened:iso(NOW - DAY)},
    {slug:"demo-4", title:"Monthly budget", url:"https://claude.ai/", kind:"sheet", desc:"Spending by category", project:"budget", pinned:false, updated:iso(NOW - 6 * DAY), opened:iso(NOW - 3 * DAY)},
    {slug:"demo-5", title:"Backup checklist", url:"https://claude.ai/", kind:"doc", desc:"What gets copied where", project:"home-lab", pinned:false, updated:iso(NOW - 9 * DAY), opened:null}]};
  var boards = {items:[
    {project:"podcast", title:"Podcast numbers", source:"", updated:iso(NOW - 2 * H), age_s:7200, data:{note:"", sections:[
      {type:"stats", title:"This month", items:[{label:"Episodes", value:"9", sub:"1 in edit"},{label:"Downloads", value:"248K", sub:"up 34%", tone:"good"},{label:"Avg. listen", value:"31 min"}]},
      {type:"flow", title:"Episode 14", steps:[{label:"Research", who:"Claude", state:"done"},{label:"Script", who:"Claude", state:"waiting", sub:"needs your title pick"},{label:"Edit", who:"Mac script", state:"idle"}]},
      {type:"list", title:"Up next", items:[{title:"Episode 15", sub:"Guest confirmed"},{title:"Episode 16", sub:"Finding a guest", tone:"warn"}]}]}},
    {project:"store", title:"Store pipeline", source:"", updated:iso(NOW - 5 * H), age_s:18000, data:{note:"", sections:[
      {type:"stats", title:"Today", items:[{label:"Orders", value:"184"},{label:"Listings live", value:"1,260"},{label:"Drafts", value:"48"}]},
      {type:"status", title:"Automations", items:[{label:"Order check", sub:"daily 7 AM", on:true},{label:"Ad report", sub:"sign-in expired", on:false}]}]}}]};
  var hist = (function(){ var days = [], runs = [];
    for (var i = 47; i >= 0; i--){ var dd = iso(NOW - i * DAY).slice(0, 10), f = .5 + .5 * Math.abs(Math.sin(i / 3));
      days.push([dd, "mini", "claude-opus-5-5", false, Math.round(3.2e6 * f), Math.round(2.4e8 * f), +(40 * f).toFixed(1), Math.round(60 * f), 2]);
      days.push([dd, "macbook", "claude-sonnet-5-5", true, Math.round(1.3e6 * f), Math.round(9e7 * f), +(15 * f).toFixed(1), Math.round(20 * f), 1]);
      ["podcast","store","home-lab"].forEach(function(p, j){ if ((i + j) % 2 === 0) runs.push([dd, p, 1 + (i + j) % 3]); }); }
    var rd = []; for (var k = 0; k < 7; k++) for (var w = 0; w < 4; w++) rd.push([sec(NOW - (27 - k * 4 - w) * DAY), Math.min(95, 6 + w * 18 + (k % 3) * 4)]);
    return {days:days, runs:runs, readings:rd.concat(readings), since:iso(NOW - 48 * DAY).slice(0, 10), bytes:3.2e6}; })();
  var weeks = []; for (var wk = 0; wk < 7; wk++) weeks.push({from:iso(NOW - (wk + 1) * 7 * DAY + 2 * DAY), to:iso(NOW - wk * 7 * DAY + 2 * DAY), pct:wk ? 78 + (wk * 7) % 21 : 83, duet:null, code_min:600 - wk * 40, updates:120 - wk * 9, current:wk === 0});
  var period = {period:{from:iso(NOW - 5 * DAY), to:iso(NOW), one_week:true}, api:usage.api, reg:reg, code:code, duet:[], credit:null, alltime:alltime, avg_pct:"83.0",
    credits:[], reading:usage.reading, reg_pct:83, duet_src:"threads", projects:upro, readings:readings, reg_since:usage.reg_since, duet_total:0, weeks_read:1};
  // notes for the Brain: made-up titles, spread over the projects, linked the way real notes are
  var GALAXY = (function(){
    var seed = 11, R = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = function(a){ return a[Math.floor(R() * a.length)]; };
    var T = {
      cortex:["Start here", "House rules", "Who does what", "Weekly review", "Helper setup", "Prompt library"],
      podcast:["Guest list", "Interview questions", "Show style", "Intro script", "Sponsor notes", "Mic settings", "Episode ideas", "Listener mail"],
      video:["Recipe ideas", "Camera angles", "Thumbnail rules", "Caption style", "Kitchen lighting", "Music picks", "Upload checklist", "Comment replies"],
      game:["Level design", "Color palette", "Sound effects", "Playtest results", "Bug list", "Store page", "Difficulty curve", "Boss puzzle"],
      store:["Brand voice", "Supplier prices", "Shipping rules", "Return policy", "Ad results", "Photo guide", "Best sellers", "Holiday plan"],
      studio:["Booking form", "Price list", "Editing presets", "Client questions", "Gallery layout", "Contract notes", "Wedding checklist"],
      newsletter:["Link pile", "Essay drafts", "Subject lines", "Chart ideas", "Reader survey", "Growth notes"],
      thesis:["Reading notes", "Methods", "Survey data", "Advisor feedback", "Chapter outline", "Citations", "Interview summary"],
      novel:["Character sheet", "Plot timeline", "World notes", "Scene list", "Dialogue ideas", "Second draft notes"],
      "home-lab":["Backup plan", "Network map", "Media server", "Power use", "Update log", "Camera setup"],
      travel:["Kyoto days", "Train passes", "Food list", "Hotel options", "Packing list"],
      spanish:["Verb table", "Word list", "Podcast notes", "Mistakes I repeat", "Travel phrases"],
      garden:["Planting calendar", "Soil notes", "Watering log", "Tomato diary", "Seed order"],
      budget:["Monthly plan", "Subscriptions", "Savings goals", "Bill dates", "Yearly review"]};
    var SZ = {video:96, store:88, game:74, podcast:66, studio:52, thesis:46, novel:40, newsletter:36, cortex:30, "home-lab":28, travel:22, spanish:18, garden:14, budget:14};
    var notes = [], links = [], by = {};
    Object.keys(SZ).forEach(function(g){ by[g] = [];
      notes.push({p:"projects/" + g + ".md", t:g, g:g, k:"note", at:sec(NOW - R() * DAY), d:"Live status of the project."});
      for (var i = 0; i < SZ[g]; i++) { var base = T[g][i % T[g].length], round = Math.floor(i / T[g].length), kind = round < 2 ? "note" : i % 5 === 0 ? "note" : "file";
        var x = {p:g + "/" + base.toLowerCase().replace(/\W+/g, "-") + "-" + (round + 1) + ".md", t:base + (round ? ", part " + (round + 1) : ""), g:g, k:kind, at:sec(NOW - Math.pow(R(), 2) * 200 * DAY), d:"What we decided about " + base.toLowerCase() + ", and why."};
        notes.push(x); by[g].push(x); links.push([x.p, "projects/" + g + ".md", "same project"]);
        if (round) links.push([x.p, g + "/" + base.toLowerCase().replace(/\W+/g, "-") + "-" + round + ".md", "builds on it"]);
        if (i > 3 && R() < .5) links.push([x.p, pick(by[g]).p, "same topic"]); } });
    [["podcast","newsletter"],["video","newsletter"],["store","studio"],["store","budget"],["video","store"],["travel","spanish"],["travel","budget"],["podcast","video"],["game","video"],["studio","video"],["home-lab","video"],["novel","newsletter"],["thesis","newsletter"],["cortex","podcast"],["cortex","store"],["cortex","game"],["garden","video"]].forEach(function(c){
      for (var i = 0; i < 3; i++) links.push([pick(by[c[0]].slice(0, 14)).p, pick(by[c[1]].slice(0, 14)).p, "mentions it"]); });
    return {galaxy:1, notes:notes, links:links, files:{}};
  })();
  var vault = {now:iso(NOW), keys:[], last:iso(NOW - 2 * H), bytes:2.4e5, total:GALAXY.notes.length, helper:"r2", folders:[{path:"~/Documents/AI", prefix:"work"}],
    files:[{p:"about/me.md", s:"open", u:iso(NOW - 3 * DAY), c:"# About me\n- Prefers short, plain answers.\n- Works on a podcast, an online store and a thesis."},
           {p:"rules/writing.md", s:"open", u:iso(NOW - 6 * DAY), c:"# Writing rules\n- Lead with the answer.\n- Short sentences, no jargon."},
           {p:"projects/podcast.md", s:"open", u:iso(NOW - 2 * H), c:"# Podcast\nRecords Mondays. Guest prep goes out 48 hours before."}],
    groups:[{k:"work/podcast", n:14, u:iso(NOW - 2 * H), b:88000},{k:"work/store", n:9, u:iso(NOW - DAY), b:52000},{k:"rules/style", n:4, u:iso(NOW - 6 * DAY), b:18000}]};
  var trig = {data:[]};

  var stripNodes = function(s){ var c = JSON.parse(JSON.stringify(s)); return c; };
  var allsum = {bills:[0,1,2,3].map(function(m){ return {day:iso(NOW - m * 30 * DAY).slice(0, 10), amount:100}; }), plan_paid:400, plan_since:iso(NOW - 90 * DAY).slice(0, 10),
    duet:0, duet_weeks:0, duet_since:null, api:58.7, api_since:iso(NOW - 75 * DAY).slice(0, 10),
    api_by:[{source:"store-bot", project:"store", cost:41.2, calls:1820, model:"claude-sonnet-5-5"}, {source:"podcast-notes", project:"podcast", cost:17.5, calls:540, model:"claude-haiku-5-5"}]};
  // Sample jobs and saved links
  var JL = [["N-11","grok","newsletter","Find five links for Sunday","queued",null,null,null,0],["V-18","gemini","video","Find the best moments in the raw video","running",null,null,null,0.3],["G-09","deepseek","game","Test the new puzzle levels","running",null,null,null,0.2],["AUTO-4","grok","game","Look for mistakes in the level files","done","finished",null,null,1.2,1],["AUTO-3","chatgpt","store","Compare the prices with five other shops","done","finished",null,null,5.5,"Two prices changed"],["S-41","chatgpt","store","Write product texts for spring","done","finished",null,null,2],["P-22","grok","podcast","Look up what listeners ask about sleep","done","finished",null,null,4],["G-09","deepseek","game","Test the new puzzle levels","done","partial","retried","Level 7 was not tested yet. It goes on from there.",7],["T-07","gemini","thesis","Check the sources in chapter 3","done","finished",null,null,8],["T-07","chatgpt","thesis","Check the sources in chapter 3","done","blocked","fixed","It could not open two of the sources, Gemini can.",9],["B-04","deepseek","budget","Sort December spending by shop","done","finished",null,null,20],["W-02","chatgpt","studio","Design a gallery page for weddings","done","finished",null,null,27]].map(function(x, i){
    var f = x[4] === "done" ? iso(NOW - x[8] * H) : null; return {id:100 - i, p:x[2], k:x[0], a:x[1], s:x[4], o:x[5], fs:x[6], fn:x[7], fr:0, par:i === 2 ? 93 : i === 8 ? 91 : null, n:null, c:iso(NOW - (x[8] + .7) * H), t:x[4] === "queued" ? null : iso(NOW - (x[8] + .6) * H), f:f, tt:x[3], pl:!!x[9], ck:x[9] && x[9] !== 1 ? iso(NOW - H) : null, cn:x[9] && x[9] !== 1 ? x[9] : null, d:x[3] + ".", r:x[4] === "done" ? "Done. The work is in the folder out." : null}; });
  var SL = [{id:5, url:"https://www.youtube.com/watch?v=example1", note:"I like how fast the cuts are", p:"video", pb:"you", title:"Editing food videos people finish", summary:"Six rules for the first ten seconds, with examples.", path:"saved/video/5.md", s:"ready", u:null, c:iso(NOW - 5 * H)},
    {id:4, url:"https://www.instagram.com/reel/example2", note:"this packaging", p:"store", pb:"ai", title:"Paper packaging that opens flat", summary:"A box without tape, and where the maker buys it.", path:"saved/store/4.md", s:"ready", u:"the spring order", c:iso(NOW - 30 * H)},
    {id:3, url:"https://example.com/sleep-study", note:null, p:null, pb:null, title:null, summary:null, path:null, s:"new", jb:"SAVE-3", u:null, c:iso(NOW - 1 * H)}];
  function answer(server, tool, input){
    if (server === "Claude Code Remote") return trig;
    var q = String((input && input.query) || "");
    if (/from mc\.ai_jobs order by id desc limit 200/.test(q)) return [{s:{j:JL}}];
    if (/from mc\.saved s where/.test(q)) return [{s:{l:SL}}];
    if (/from mc\.ai_jobs where started_at is not null/.test(q)) return [{s:{j:JL.filter(function(j){ return j.t && NOW - new Date(j.t) < 24 * H; }).map(function(j){ return {p:j.p, k:j.k, a:j.a, s:j.s, t:j.t, f:j.f || iso(NOW), tt:j.tt, d:j.d, n:null, r:j.r}; }), e:[]}}];
    var oj = /from mc\.ai_jobs x where x\.id = (\d+)/.exec(q); if (oj) { var jj = JL.filter(function(j){ return j.id === +oj[1]; })[0]; return [{s:{d:jj.d, r:jj.r, m:jj.s === "done" ? [{name:"out/result.md", size:14200}] : null, n:null, dir:jj.p + "/" + jj.k, pics:[], next:JL.filter(function(j){ return j.par === jj.id; }).map(function(j){ return {id:j.id, k:j.k, a:j.a}; })}}]; }
    if (/content\) as s from mc\.vault where path = 'saved\//.test(q)) return [{s:{t:"What matters in it, written down by your main AI, with the parts it could not see named."}}];
    if (/mc\.(save_link|saved_set)/.test(q)) return [{s:{ok:true}}];
    if (/mc\.snapshot\(\)/.test(q)) return [{s:stripNodes(snap)}];
    if (/mc\.artifact_list/.test(q)) return [{s:arts}];
    if (/mc\.board_list/.test(q)) return [{s:boards}];
    if (/mc\.usage_history/.test(q)) return [{s:hist}];
    if (/mc\.alltime_summary/.test(q)) return [{s:JSON.stringify(allsum)}];
    if (/mc\.usage_weeks/.test(q)) return [{s:JSON.stringify(weeks)}];
    if (/mc\.usage_period/.test(q)) return [{s:JSON.stringify(period)}];
    if (/mc\.cortex_view/.test(q)) return [{v:vault}];
    var np = /content\) as s from mc\.vault where path = '([^']+)'/.exec(q); if (np) { var hit = GALAXY.notes.filter(function(x){ return x.p === np[1]; })[0]; if (hit) return [{s:{c:"# " + hit.t + "\n" + hit.d}}]; }
    return [{ok:true, demo:true}];
  }
  var demoMcp = {
    callTool:function(server, tool, input){ return new Promise(function(res){ setTimeout(function(){ res({payload:answer(server, tool, input)}); }, 120); }); },
    watchTool:function(server, tool, input, handler){ setTimeout(function(){ handler({type:"data", result:{payload:answer(server, tool, input), cache:{storedAt:Date.now()}}}); }, 150); return function(){}; },
    invalidate:function(){ return Promise.resolve(); },
    listTools:function(){ return Promise.resolve([]); }
  };
  // The web version: outside Claude the page talks to your own database through public.cortex_page(), with a key that only this browser has.
  var inClaude = !!(window.claude && window.claude.use), web = null;
  if (!inClaude) {
    var link = /[#&]connect=([a-z0-9]{20})\.([A-Za-z0-9._-]{20,400})/.exec(location.hash || "");
    try { web = JSON.parse(LS("cx-web") || "null"); } catch(e){}
    // An icon on a phone's Home Screen starts with nothing saved, so the address keeps the two public values.
    if (!link && !web) link = /[?&]connect=([a-z0-9]{20})\.([A-Za-z0-9._-]{20,400})/.exec(location.search || "");
    var keep = web && web.ok ? web : null;
    try { history.replaceState(null, "", location.pathname + (keep ? "?connect=" + keep.pid + "." + keep.key : "") + (link ? "" : location.hash)); } catch(e){}
    // A link never connects by itself: the person says yes first, because anyone can make a link.
    var other = link && (!web || web.pid !== link[1]) ? [link[1], link[2]] : null;
    if (link && !other && (!web || web.pid !== link[1] || web.key !== link[2])) {
      var b = new Uint8Array(32); crypto.getRandomValues(b);
      web = {pid:link[1], key:link[2], secret:Array.prototype.map.call(b, function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""), ok:false};
      try { localStorage.setItem("cx-web", JSON.stringify(web)); } catch(e){}
    }
    if (web && web.ok && pid !== web.pid) { try { localStorage.setItem("cx-pid", web.pid); localStorage.removeItem("cx-demo"); } catch(e){} pid = web.pid; wantDemo = false; document.documentElement.classList.remove("cx-demo", "cx-nopid"); }
    if (!wantDemo && !(web && web.ok)) { wantDemo = true; document.documentElement.classList.add("cx-demo"); }
  }
  // Saved copies belong to one database. The demo or another Cortex starts clean, so numbers never mix.
  try {
    var scope = wantDemo ? "demo" : pid;
    if (localStorage.getItem("cx-scope") !== scope) {
      Object.keys(localStorage).forEach(function(k){ if (/^(cx-ais|cx-aitok|cx-allv|cx-gx|cx-brainxd|mc-hist|mc-up|mc-uh|mc-uweeks|mc-vault|mc[.-]arts)/.test(k)) localStorage.removeItem(k); });
      localStorage.setItem("cx-scope", scope);
    }
  } catch(e){}
  function webAsk(q){
    return fetch("https://" + web.pid + ".supabase.co/rest/v1/rpc/cortex_page", {method:"POST", headers:{apikey:web.key, "Content-Type":"application/json"}, body:JSON.stringify({p_key:web.secret, p_sql:q})})
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
        if (j && j.ok) return {payload:j.rows};
        if (j && j.error === "not paired") throw {code:"not_paired", message:"This browser isn't paired with your Cortex."};
        throw {code:"web_" + r.status, message:(j && (j.message || j.error)) || "Your database didn't answer."};
      }); });
  }
  var webMcp = web && web.ok ? {
    callTool:function(server, tool, input){ return tool === "execute_sql" ? webAsk(input.query) : Promise.reject({code:"bad_request", message:"Only in Claude"}); },
    watchTool:function(server, tool, input, handler){ if (tool !== "execute_sql") return function(){}; var go = function(){ if (document.hidden) return; webAsk(input.query).then(function(r){ handler({type:"data", result:{payload:r.payload, cache:{storedAt:Date.now()}}}); }, function(e){ handler({type:"error", error:e}); }); };
      webMcp.again = go; var t = setInterval(go, 45000); document.addEventListener("visibilitychange", go); return function(){ clearInterval(t); }; },
    invalidate:function(){ if (webMcp.again) webMcp.again(); return Promise.resolve(); },
    listTools:function(){ return Promise.resolve([]); }
  } : null;
  window.CX_WEB = {on:!inClaude, conf:web, other:other, ask:webAsk, mcp:webMcp};
  if (!inClaude) [["link", "rel", "apple-touch-icon", "href", "docs/icon.png"], ["link", "rel", "icon", "href", "docs/icon.png"], ["meta", "name", "apple-mobile-web-app-capable", "content", "yes"], ["meta", "name", "mobile-web-app-capable", "content", "yes"], ["meta", "name", "apple-mobile-web-app-title", "content", "Cortex"], ["meta", "name", "apple-mobile-web-app-status-bar-style", "content", "black-translucent"]].forEach(function(x){
    var n = document.createElement(x[0]); n.setAttribute(x[1], x[2]); n.setAttribute(x[3], x[4]); document.head.appendChild(n); });
  window.CX_STARTER = {demo:wantDemo, pid:wantDemo ? "YOUR_PROJECT_ID" : pid, mcp:demoMcp, galaxy:GALAXY, name:LS("cx-name")};
})();
