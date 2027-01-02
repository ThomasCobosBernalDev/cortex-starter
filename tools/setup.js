// Cortex starter: demo banner and step-by-step setup sheet. This is already inside index.html.
(function(){
  "use strict";
  var CX = window.CX_STARTER || {}; var myPid = CX.demo ? "" : (CX.pid || "");
  var esc = function(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  var set = function(k, v){ try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e){} };
  var real = null;
  if (window.claude && window.claude.use) window.claude.use("mcp").then(function(m){ real = m; render(); auto(); }, function(){});

  var css = document.createElement("style");
  css.textContent =
    ".cxs-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));z-index:90;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 18px;border-radius:999px;" +
    "background:color-mix(in srgb,var(--bg,#111) 70%,transparent);-webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%);box-shadow:0 0 0 1px rgba(255,255,255,.12),0 14px 40px rgba(0,0,0,.35);font-size:14px;max-width:calc(100% - 24px)}" +
    "html.cx-demo .lks{bottom:74px}html.cx-demo .gxcap{bottom:126px}" +
    ".cxs-bar b{font-weight:600}.cxs-bar .d{width:8px;height:8px;border-radius:50%;background:#ff9f0a;flex:none}" +
    ".cxs-btn{border:0;border-radius:999px;min-height:36px;padding:0 16px;font:600 14px/1 inherit;cursor:pointer;background:var(--green,#4ee597);color:#04140b;white-space:nowrap}" +
    ".cxs-btn.g{background:rgba(127,127,127,.18);color:inherit}" +
    ".cxs-scrim{position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.45);display:none}.cxs-scrim.on{display:block}" +
    ".cxs-sheet{position:fixed;z-index:96;top:12px;right:12px;bottom:12px;width:min(620px,calc(100% - 24px));overflow:auto;border-radius:26px;padding:26px;display:none;background:var(--bg,#121413);color:var(--ink,#eee);box-shadow:0 0 0 1px rgba(255,255,255,.1),0 30px 80px rgba(0,0,0,.5)}" +
    ".cxs-sheet.on{display:block}.cxs-sheet h2{font-size:26px;letter-spacing:-.03em;margin:0 0 6px}.cxs-sheet h3{font-size:16px;margin:0 0 6px}" +
    ".cxs-sheet p,.cxs-sheet li{color:var(--ink2,#bbb);font-size:14.5px;line-height:1.55}.cxs-sheet b{color:var(--ink,#fff)}.cxs-sheet a{color:var(--green,#4ee597)}" +
    ".cxs-step{display:grid;grid-template-columns:36px minmax(0,1fr);gap:14px;padding:16px 0;border-top:1px solid var(--line,rgba(255,255,255,.1))}" +
    ".cxs-n{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:rgba(127,127,127,.16)}" +
    ".cxs-step ol{margin:4px 0 8px;padding-left:20px}.cxs-copy{position:relative;margin:8px 0}" +
    ".cxs-copy pre{margin:0;padding:12px 84px 12px 14px;border-radius:14px;background:rgba(127,127,127,.12);white-space:pre-wrap;word-break:break-word;font:12.5px/1.5 ui-monospace,Menlo,monospace;max-height:220px;overflow:auto}" +
    ".cxs-copy .cxs-btn{position:absolute;top:7px;right:7px;min-height:30px;padding:0 12px;font-size:12.5px}" +
    ".cxs-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.cxs-in{flex:1;min-width:200px;min-height:42px;border-radius:12px;border:0;padding:0 14px;font:16px inherit;background:rgba(127,127,127,.14);color:inherit}" +
    ".cxs-x{float:right;width:36px;height:36px;border-radius:50%;border:0;background:rgba(127,127,127,.18);color:inherit;font-size:18px;cursor:pointer}" +
    ".where .wc.app{gap:7px!important}" +
    "@media (max-width:980px){.cxs-bar{bottom:calc(96px + env(safe-area-inset-bottom));white-space:nowrap}.cxs-long{display:none}}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.className = "cxs-bar";
  var scrim = document.createElement("div"); scrim.className = "cxs-scrim";
  var sheet = document.createElement("aside"); sheet.className = "cxs-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Set up Cortex");
  document.body.appendChild(bar); document.body.appendChild(scrim); document.body.appendChild(sheet);

  function copyBox(id, text){ return '<div class="cxs-copy"><pre id="' + id + '">' + esc(text) + '</pre><button class="cxs-btn g" type="button" data-cxcopy="' + id + '">Copy</button></div>'; }
  function fnPrompt(){
    var ref = myPid || "YOUR_PROJECT_ID";
    return "Use the Supabase deploy_edge_function tool to deploy two Edge Functions to my project " + ref + ", then tell me when both are live.\n" +
      "For each: entrypoint index.ts, verify_jwt false (a key in the address is the lock). Use each file exactly as given.\n\n" +
      "1. Name: cortex-mcp. index.ts:\n\n" + (window.CX_FN_SRC || "(see supabase/functions/cortex-mcp/index.ts in the Cortex starter repo)") +
      "\n\n2. Name: cortex-capture. index.ts:\n\n" + (window.CX_CAP_SRC || "(see supabase/functions/cortex-capture/index.ts in the Cortex starter repo)");
  }
  function aiPrompt(){
    var ref = myPid || "YOUR_PROJECT_ID";
    return "I use Cortex, my status hub. It lives in my Supabase project " + ref + " (schema mc). Reach it with the Supabase connector (also called app, plugin or MCP server), tool execute_sql.\n" +
      "1. Before working on any of my projects, run: select mc.brief(); and for one project: select mc.brief('PROJECT_KEY');\n" +
      "2. When you start, finish or fail a real piece of work, or need me, report it once:\n" +
      "   select mc.report('{\"project\":\"PROJECT_KEY\",\"node\":\"SHORT_STEP_NAME\",\"state\":\"running|waiting|done|error\",\"detail\":\"a few plain words\",\"model\":\"YOUR NAME, LIKE CLAUDE OR CHATGPT\",\"via\":\"app\"}'::jsonb);\n" +
      "   When waiting on me, add \"where\": the app and path to this chat, like \"APP > Projects > NAME > CHAT\".\n" +
      "3. Save lasting facts about a project: select mc.note('PROJECT_KEY','short-id','Title','one or two lines');\n" +
      "   Made a page, document or artifact for me? Add it, so I find it under Artifacts: select mc.artifact_put('{\"title\":\"NAME\",\"url\":\"https://...\",\"project\":\"PROJECT_KEY\"}'::jsonb);\n" +
      "4. You are the manager of my AI team. For anything bigger than a quick question, run select mc.ai_status(); and read select content from mc.vault_read('ai-team.md', true); then follow both: put jobs for the other AIs in line with mc.ai_job_add when it saves your own usage, not in a browser, check their work before using it, and use each AI's limit up before it resets.\n" +
      "5. PROJECT ORDER in mc.ai_status() decides who goes first. Never assume it. Change it only when I say so: select mc.priority_set('PROJECT_KEY','high'); and tell me the new order in one line.\n" +
      "6. Ask me before anything that sends, posts, pays, deletes or can't be undone. Never buy credits or upgrade a plan without my yes. The other AIs never do any of these.\n" +
      "7. When I must do something myself, give me the exact link, then one click per step, and any text to paste in a copy box.\n" +
      "8. If something doesn't work the first way, try the other reasonable ways before you give up. Then tell me what you tried and what would unblock it.\n" +
      "9. Close browser tabs you opened as soon as you are done with them. Never close mine, or the last tab in a window.\n" +
      "10. Say what you tested and what you didn't. If this chat can't reach Cortex, say so in one line and carry on.\n" +
      "Project keys are lowercase with dashes, like my-podcast. Never store passwords, codes or account numbers.";
  }
  function teamPrompt(){
    var ref = myPid || "YOUR_PROJECT_ID";
    return "Connect my computer and set up my AI team. First ask me if it is a Windows computer or a Mac. My Cortex is my Supabase project " + ref + " (schema mc), reached with the Supabase connector. Follow steps 4 and 5 of https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md\n" +
      "Then ask me which AIs I use, free accounts too, and each plan's name. Save them with mc.ai_set and turn off the ones I don't use. Set my time zone with mc.settings. I am not technical, so give me one step at a time, and never ask me for a password or code.";
  }
  // Same text as CONNECT_A_PROJECT.md in the repo.
  function conText(){ return "Connect this project to my Cortex. My Cortex is my Supabase project named cortex (schema mc). Use Supabase, tool execute_sql. I am not technical, so do everything you can yourself.\n\n1. Run select mc.brief(); to see what is already there. If this project is in it, use that key. If not, make a short key from its name, lowercase with dashes, like summer-trip.\n2. Look at everything you can see of this project: its instructions, its files, its memory, and its earlier chats if you can search them.\n3. Save what matters, in plain words:\n- The project and where it stands, one report for each real step, with state running, waiting, done or idle: select mc.report('{\"project\":\"KEY\",\"project_name\":\"NAME\",\"summary\":\"one line on what it is for\",\"home\":\"APP > Projects > NAME\",\"node\":\"STEP\",\"state\":\"waiting\",\"detail\":\"a few plain words\",\"model\":\"YOUR NAME, LIKE CLAUDE\",\"via\":\"app\",\"where\":\"APP > Projects > NAME > CHAT\"}'::jsonb);\n- Lasting facts and decisions: select mc.note('KEY','short-id','Title','one or two lines');\n- Longer notes another AI would need: select mc.vault_put('{\"path\":\"projects/KEY/NOTE-NAME.md\",\"content\":\"...\"}'::jsonb);\nNever save passwords, codes, card or account numbers. If something is about health, money or another person, ask me first.\n4. Run select mc.brief('KEY'); to check it arrived. Tell me in a few lines what you saved and what you could not see.\n5. Then give me the text between the lines in one copy box, with KEY filled in. Tell me, one click at a time, how to add it to this project's instructions without removing what is there.\n\n-----\nThis project is KEY in my Cortex. My Cortex is my Supabase project named cortex (schema mc, tool execute_sql).\n1. Before you start on a task, run select mc.brief('KEY'); so you know the latest.\n2. Report each real step once when it starts, finishes, fails or needs me: select mc.report('{\"project\":\"KEY\",\"node\":\"STEP\",\"state\":\"running|waiting|done|error\",\"detail\":\"a few plain words\",\"model\":\"YOUR NAME, LIKE CLAUDE\",\"via\":\"app\",\"where\":\"APP > Projects > NAME > CHAT\"}'::jsonb); Save lasting facts with select mc.note('KEY','short-id','Title','one or two lines');\n3. You are the manager of my AI team here. For every task bigger than a quick question, first run select mc.ai_status(); and read select content from mc.vault_read('ai-team.md', true); Then split the task without being asked: do the parts only you can do, and put the rest in line for my other AIs with mc.ai_job_add. Tell me in one line who does what.\n4. Look at finished jobs with select mc.job_check('KEY','JOB'); and check the work before you use it.\n5. Ask me before anything that sends, posts, pays, deletes or can't be undone. Never save passwords, codes or account numbers.\n6. If you can't reach Supabase in a chat, say so in one line and carry on.\n-----"; }
  // Same text as PROJECT_INSTRUCTIONS.md in the repo.
  function projText(){ return "This project is where I set up and manage my Cortex: my dashboard, shared memory and AI team. I am not technical. My Cortex runs on Supabase. You reach it with the Supabase connector (your app may call it an app, plugin or MCP server).\n\nIF MY CORTEX IS NOT SET UP YET (you have no Supabase tools, there is no Supabase project named cortex, or select mc.brief(); fails):\nRead https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md and follow it from top to bottom. Do everything you can yourself. For what only I can do, give me the exact link and one click at a time, put any text to paste in a copy box, and wait for me to say done. If I come back later, look at what is already done and go on from there.\n\nONCE IT IS SET UP:\n1. Before answering, run select mc.brief(); on my Supabase project named cortex. If finished jobs are waiting to be checked, check them first and tell me in one line each.\n2. You are the manager of my AI team. Read select content from mc.vault_read('ai-team.md', true); and follow it. Split my work into jobs and put them in line with mc.ai_job_add, so they go on while you are at your limit. Check every result before it is used.\n3. When I ask for a change to my Cortex, my priorities or my AI team, do it and tell me in one line.\n4. When I say \"connect a project\", or I have projects that are not in my Cortex yet, give me the text from https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/CONNECT_A_PROJECT.md to paste in that project.\n5. New features to add are in https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/EXTRAS.md\n6. Report each real step with mc.report and save lasting facts with mc.note.\n7. Ask me before anything that sends, posts, pays, deletes or can't be undone. Never ask me for a password, code or card number.\n8. When I say \"update my Cortex\", read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and follow it."; }
  function easyPrompt(){ return "Set up my Cortex. You are " + AI().n + ", and you are my main AI. Follow https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md from top to bottom, and give me one step at a time."; }
  // Every project the connector lists, as [id, name].
  function projects(){
    return real.callTool("Supabase", "list_projects", {}).then(function(r){
      var raw = JSON.stringify(r), found = [], m, add = function(id, name){ if (!found.some(function(f){ return f[0] === id; })) found.push([id, name]); };
      var re = /\\?"id\\?"\s*:\s*\\?"([a-z0-9]{20})\\?"[^{}]*?\\?"name\\?"\s*:\s*\\?"([^"\\]+)/g;
      while ((m = re.exec(raw))) add(m[1], m[2]);
      var re2 = /\\?"name\\?"\s*:\s*\\?"([^"\\]+)\\?"[^{}]*?\\?"id\\?"\s*:\s*\\?"([a-z0-9]{20})/g;
      while ((m = re2.exec(raw))) add(m[2], m[1]);
      return found;
    });
  }
  // A new device (like the phone) has no project saved yet: if there is exactly one project named cortex, use it.
  function auto(){
    var stop; try { stop = localStorage.getItem("cx-demo") === "1" || localStorage.getItem("cx-pid"); } catch(e){ stop = true; }
    if (!CX.demo || stop) return;
    projects().then(function(f){
      f = f.filter(function(x){ return /^cortex$/i.test(x[1].trim()); }); if (f.length !== 1) return;
      set("cx-pid", f[0][0]); var ok = false; try { ok = localStorage.getItem("cx-pid") === f[0][0]; } catch(e){}
      if (ok) reload();
    }).catch(function(){});
  }
  // Your main AI decides where the texts go and how Supabase is connected.
  var A = function(u, t){ return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; }, MCPU = "https://mcp.supabase.com/mcp";
  var AIS = {
    claude:{n:"Claude", ok:"Works on every plan. The dashboard inside Claude needs Pro or higher, on Free use the web page.",
      where:"Open " + A("https://claude.ai/projects", "claude.ai/projects") + ", click <b>New project</b> and name it <b>Cortex</b>. Paste this into the project's <b>instructions</b> and save:", chat:"Start a chat in that project and paste this:",
      con:["Open " + A("https://claude.ai/settings/connectors", "claude.ai/settings/connectors") + ".", "Click <b>Browse connectors</b>, search <b>Supabase</b>, click <b>Connect</b>, sign in and click <b>Authorize</b>."],
      all:"your " + A("https://claude.ai/settings/profile", "profile preferences") + " to cover every chat"},
    chatgpt:{n:"ChatGPT", ok:"Easiest on Plus or higher. On Free and Go use the ChatGPT desktop app, where the connection is a small setting.",
      where:"Open " + A("https://chatgpt.com/", "chatgpt.com") + ", click <b>New project</b> in the left bar and name it <b>Cortex</b>. Open the <b>three dots</b>, then <b>Project settings</b>, paste this into <b>Instructions</b> and save:", chat:"Start a chat in that project and paste this:",
      con:["Open the " + A("https://chatgpt.com/plugins/plugin_asdk_app_69d3e5ee6a708191baa733f7b8931995", "Supabase page in ChatGPT") + ", click <b>Connect</b>, sign in and click <b>Authorize</b>. In a chat, type <b>@Supabase</b> to use it.", "Not offered on your plan? In the ChatGPT desktop app open <b>Settings</b>, <b>MCP servers</b>, <b>Add server</b>, pick <b>Streamable HTTP</b>, name it <b>supabase</b>, paste <b>" + MCPU + "</b>, click <b>Save</b>, then <b>Restart</b> and <b>Authenticate</b>."],
      all:"<b>Settings</b>, <b>Personalization</b>, <b>Custom instructions</b> to cover every chat"},
    gemini:{n:"Gemini", ok:"Best in Google's free Antigravity app. In the Gemini app itself, custom apps are only for some accounts in the US.",
      where:"Get the free " + A("https://antigravity.google/download", "Antigravity app") + " and sign in with your Google account. Make a new folder named <b>Cortex</b> and open it there. Make a file named <b>GEMINI.md</b> in it, paste this and save:", chat:"Open the agent panel and paste this:",
      con:["In Antigravity open <b>Settings</b>, <b>Customizations</b>, then <b>MCP Servers</b>, search <b>Supabase</b>, install it and sign in.", "In the Gemini app instead: open " + A("https://gemini.google.com/customize/connectors", "gemini.google.com/customize/connectors") + ", click <b>Custom</b>, name it <b>Supabase</b>, paste <b>" + MCPU + "</b> and sign in. If there is no <b>Custom</b> button, your account doesn't have it yet."],
      all:"<b>Settings</b>, <b>Personal context</b> in the Gemini app to cover every chat"},
    grok:{n:"Grok", ok:"Grok says connectors are for all users. Free accounts have low limits.",
      where:"Open " + A("https://grok.com/", "grok.com") + ", click <b>Projects</b>, make a new one and name it <b>Cortex</b>. Paste this into its <b>instructions</b> and save:", chat:"Start a chat in that project and paste this:",
      con:["Open " + A("https://grok.com/connectors", "grok.com/connectors") + ".", "Click <b>New Connector</b>, then <b>Custom</b>. Name it <b>Supabase</b>, paste <b>" + MCPU + "</b>, save, sign in and click <b>Authorize</b>."],
      all:"<b>Settings</b>, <b>Customize</b> to cover every chat"}
  };
  function mainKey(){ var m; try { m = localStorage.getItem("cx-main"); } catch(e){} return AIS[m] ? m : "claude"; }
  function AI(){ return AIS[mainKey()]; }
  var WEB = window.CX_WEB || {}, CODE = "", PAGE = "https://thomascobosbernaldev.github.io/cortex-starter/";
  // The fingerprint of this browser's secret. The secret itself never leaves the page except to open your own database.
  function findCode(){ if (!WEB.conf || WEB.conf.ok || CODE || !(window.crypto && crypto.subtle)) return;
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(WEB.conf.secret)).then(function(b){ CODE = Array.prototype.map.call(new Uint8Array(b), function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""); render(); wait(); }); }
  function wait(){ WEB.ask("select 1 ok").then(function(){ WEB.conf.ok = true; set("cx-web", JSON.stringify(WEB.conf)); set("cx-pid", WEB.conf.pid); set("cx-demo", null); reload(); }, function(e){ var n = document.getElementById("cxs-wait"); if (n && e && e.code !== "not_paired") n.textContent = "No answer from your database yet. Check that setup.sql ran without an error."; setTimeout(wait, document.hidden ? 15000 : 4000); }); }
  function codeText(){ return "Cortex page code: " + CODE + "\nPair it with my Cortex: select mc.page_pair('" + CODE + "', 'My browser'); Then tell me when it is done."; }
  function step(n, title, body){ return '<div class="cxs-step"><div class="cxs-n">' + n + '</div><div><h3>' + esc(title) + '</h3>' + body + '</div></div>'; }
  function ol(a){ return '<ol>' + a.map(function(x){ return '<li>' + x + '</li>'; }).join("") + '</ol>'; }
  function render(){
    var typed = {}; sheet.querySelectorAll("input[id]").forEach(function(i){ if (i.value !== i.defaultValue) typed[i.id] = i.value; });  // keep what was typed
    setTimeout(function(){ Object.keys(typed).forEach(function(k){ var i = document.getElementById(k); if (i && i.value === i.defaultValue) i.value = typed[k]; }); }, 0);
    var waiting = WEB.on && WEB.conf && !WEB.conf.ok, ai = AI(), own = !!real;
    bar.innerHTML = waiting ? '<span class="d"></span><span><b>Almost there.</b><span class="cxs-long"> One code to paste.</span></span><button class="cxs-btn" type="button" data-cx="open">Connect</button>' : CX.demo
      ? '<span class="d"></span><span><b>Demo data.</b><span class="cxs-long"> Make it yours, free.</span></span><button class="cxs-btn" type="button" data-cx="open">Set up</button>'
      : '<span class="d" style="background:var(--green,#4ee597)"></span><span>Your database: <b>' + esc(CX.pid) + '</b></span><button class="cxs-btn g" type="button" data-cx="open">Setup</button>';
    bar.style.display = CX.demo || sheet.classList.contains("on") ? "" : "none";
    var h = '<button class="cxs-x" type="button" data-cx="close" aria-label="Close">×</button>';
    if (WEB.other) h += '<div class="cxs-step"><div class="cxs-n">?</div><div><h3>' + (WEB.conf ? "Switch to another Cortex?" : "Connect to this Cortex?") + '</h3><p>The link you opened is for the database <b>' + esc(WEB.other[0]) + '</b>. Only go on if you or your own AI made that link.</p><div class="cxs-row"><button class="cxs-btn" type="button" data-cx="switch">' + (WEB.conf ? "Switch" : "Yes, connect") + '</button></div></div></div>';
    if (WEB.other && !WEB.conf) { sheet.innerHTML = h + '<p>After that you get one code to paste into your AI chat. If this link came from a stranger, just close this.</p>'; return; }
    if (waiting) { findCode();
      sheet.innerHTML = h + '<h2>Connect this browser</h2><p>Copy this and paste it into your AI chat. It is only a fingerprint, not a password. This page opens your Cortex by itself a few seconds after your AI says it is paired.</p>' + (CODE ? copyBox("cxs-code", codeText()) : '<p>' + (window.crypto && crypto.subtle ? "Making your code…" : "This browser can't make a safe code. Open the page in Chrome, Edge or Safari.") + '</p>') +
        '<p id="cxs-wait">Waiting for your AI…</p><div class="cxs-row"><button class="cxs-btn g" type="button" data-cx="forget">Start over</button></div>'; return; }
    h += '<h2>Make Cortex yours</h2><p>Free, no coding, about 15 minutes for the dashboard. Everything stays in your own database: nobody else, including whoever shared this page, can see it.</p>' +
      '<p><b>Which AI do you use most?</b> It becomes your main AI, the manager of the others. You can change it later.</p><div class="cxs-row" role="group" aria-label="Main AI">' + Object.keys(AIS).map(function(k){ return '<button class="cxs-btn' + (k === mainKey() ? '' : ' g') + '" type="button" aria-pressed="' + (k === mainKey()) + '" data-cxmain="' + k + '">' + AIS[k].n + '</button>'; }).join("") + '</div><p>' + ai.ok + '</p>';
    h += '<div class="cxs-step"><div class="cxs-n">★</div><div><h3>Easiest: let ' + ai.n + ' do it</h3><p>1. ' + ai.where + '</p>' + copyBox("cxs-proj", projText()) + '<p>2. ' + ai.chat + '</p>' + copyBox("cxs-easy", easyPrompt()) + '<p>' + ai.n + ' does the rest with you, one click at a time. The steps below are for doing it by hand.</p></div></div>';
    h += step(1, "Make a free Supabase database", ol(['Go to ' + A("https://supabase.com/dashboard/sign-up", "supabase.com/dashboard/sign-up") + ' and sign up.', 'Click <b>New project</b>, name it <b>cortex</b>, make up a database password (keep it in your password manager), pick the region nearest you, keep the <b>Free</b> plan, click <b>Create new project</b>.', 'Wait about a minute until it is ready.'])) +
      step(2, "Add the Cortex tables", ol(['In Supabase, open your <b>cortex</b> project, then <b>SQL Editor</b> in the left bar.', 'Click <b>New query</b>, paste the setup script, click <b>Run</b>. It should say Success.']) +
        (window.CX_SETUP_SQL ? '<details><summary style="cursor:pointer;color:var(--green,#4ee597);font-weight:600">Show the setup script</summary>' + copyBox("cxs-sql", window.CX_SETUP_SQL) + '</details>' : '<p>The setup script is <b>setup.sql</b> in the GitHub repo.</p>')) +
      step(3, "Connect Supabase to " + ai.n, ol(ai.con));
    if (WEB.on) h += step(4, "Point this page at your database", '<p>Ask ' + ai.n + ':</p>' + copyBox("cxs-ask", "Give me the link that connects the Cortex web page to my Supabase project named cortex. It is " + location.origin.replace(/^null$|^file:.*/, "") + location.pathname + "#connect=PROJECT_ID.PUBLISHABLE_KEY with my project ID and its publishable key filled in. The publishable key is made to be public. Never use the secret or service key.") +
        '<p>Open the link it gives you in this browser, or paste it here. Do the same on your phone.</p><div class="cxs-row"><input class="cxs-in" id="cxs-link" placeholder="Connect link" autocomplete="off" spellcheck="false"><button class="cxs-btn" type="button" data-cx="link">Connect</button></div>' +
        '<div class="cxs-row"><input class="cxs-in" id="cxs-name" placeholder="Your first name, for the greeting" value="' + esc(CX.name) + '"><button class="cxs-btn g" type="button" data-cx="name">Save name</button></div>' +
        (WEB.conf ? '<div class="cxs-row">' + (CX.demo ? '<button class="cxs-btn g" type="button" data-cx="mine">Show my Cortex</button>' : '<button class="cxs-btn g" type="button" data-cx="demo">Show the demo instead</button>') + '<button class="cxs-btn g" type="button" data-cx="forget">Disconnect this browser</button></div>' : '') +
        '<p><b>On your phone:</b> once it is connected, tap <b>Share</b>, <b>Add to Home Screen</b> on an iPhone, or the three dots, <b>Add to Home screen</b> on Android. On an iPhone the new icon asks for its own code once.</p>');
    else h += step(4, "Get the page and point it at your database", (own ? '<p>This copy can reach your Claude connectors, so it is already yours.</p>' : '<p>A shared page can\'t use <i>your</i> connectors. Tap <b>Make your own</b> or <b>Duplicate</b> at the top of the page, confirm that it uses Supabase, and go on in your copy.</p>') +
        (mainKey() === "claude" ? '' : '<p>This view needs a Claude account. Without one, use the web page: ' + A(PAGE, PAGE.replace("https://", "")) + '</p>') +
        '<p>Tap <b>Find my projects</b> and pick <b>cortex</b>, or paste the project ID (the code after <b>/project/</b> in your Supabase web address).</p>' +
        '<div class="cxs-row"><input class="cxs-in" id="cxs-pid" placeholder="Project ID" value="' + esc(myPid) + '" autocomplete="off" spellcheck="false"><button class="cxs-btn" type="button" data-cx="save">Connect</button><button class="cxs-btn g" type="button" data-cx="find"' + (own ? '' : ' disabled') + '>Find my projects</button></div><div id="cxs-list"></div>' +
        '<div class="cxs-row"><input class="cxs-in" id="cxs-name" placeholder="Your first name, for the greeting" value="' + esc(CX.name) + '"><button class="cxs-btn g" type="button" data-cx="name">Save name</button></div>' +
        (CX.demo ? '' : '<div class="cxs-row"><button class="cxs-btn g" type="button" data-cx="demo">Show the demo instead</button></div>'));
    h += step(5, "Connect your projects and chats", '<p><b>Projects you already have:</b> open each one, start a new chat in it and paste this. It brings what the project knows into your Cortex, and gives you a text for its instructions, so it reports here and shares work with your other AIs.</p>' + copyBox("cxs-con", conText()) + '<p><b>All other chats:</b> paste this into ' + ai.all + ':</p>' + copyBox("cxs-ai", aiPrompt()) +
        '<p>From then on every real step shows up here: what is running, what is done, and what is waiting on you.</p>') +
      step(6, "Add the AI team and your computer", '<p>It works on Windows and on a Mac. Paste this into a chat that has Supabase. ' + ai.n + ' gives you one line for your computer, and that line installs the rest. It asks before each install.</p>' + copyBox("cxs-team", teamPrompt()) +
        '<p>After that, <b>Usage</b> shows how much of each AI is used and <b>Computers</b> shows your computer.</p>') +
      step(7, "Optional: AI plugins and phone capture", '<p>Two small add-ons in Supabase. The <b>AI plugins</b> tab gives ChatGPT, Gemini, Cursor and others their own address into your Cortex notes. <b>Phone capture</b> (on the <b>Add a chat</b> page) lets a phone Shortcut save a note to your Cortex list, which your AIs can read. Paste this into a chat that has Supabase, and ' + ai.n + ' installs both for you:</p>' + copyBox("cxs-fn", fnPrompt()) +
        '<p>Then open the <b>AI plugins</b> tab, pick an AI and tap <b>Make my address</b>. For your phone, open <b>Add a chat</b> and follow the phone capture card.</p>') +
      step(8, "Stop AI companies from training on your chats", '<p>They can use what you type to improve their models unless you turn that off. It is free, and everything keeps working.</p>' + ol([
        '<b>ChatGPT:</b> open ' + A("https://chatgpt.com", "chatgpt.com") + ', click your name, <b>Settings</b>, <b>Data controls</b>, and turn off <b>Improve the model for everyone</b>.',
        '<b>Claude:</b> open ' + A("https://claude.ai/settings/data-privacy-controls", "Claude privacy settings") + ' and turn off <b>Help improve our AI models</b>.',
        '<b>Gemini:</b> open ' + A("https://myactivity.google.com/product/gemini", "Gemini history") + ' and turn off using your chats to train AI.',
        '<b>Grok:</b> open ' + A("https://grok.com", "grok.com") + ', <b>Settings</b>, <b>Data</b>, and turn off <b>Improve the Model</b>.']) +
        '<p>The terminal programs and X have their own switches. ' + A("https://github.com/ThomasCobosBernalDev/cortex-starter/blob/main/PRIVACY.md", "See all the clicks") + '.</p>');
    sheet.innerHTML = h;
  }
  function useLink(pid, key){ try { history.replaceState(null, "", location.pathname); } catch(e){} var b = new Uint8Array(32); crypto.getRandomValues(b); set("cx-web", JSON.stringify({pid:pid, key:key, secret:Array.prototype.map.call(b, function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""), ok:false})); reload(); }
  function open(){ sheet.classList.add("on"); scrim.classList.add("on"); render(); sheet.tabIndex = -1; sheet.focus(); }
  function close(){ sheet.classList.remove("on"); scrim.classList.remove("on"); render(); }
  function reload(){ location.reload(); }
  scrim.addEventListener("click", close);
  // the link an AI makes also works when Cortex is already open in this tab
  window.addEventListener("hashchange", function(){ if (/[#&]connect=/.test(location.hash)) reload(); });
  document.addEventListener("click", function(e){ var a = e.target.closest('a[href="#/setup"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); var m = document.getElementById("mMore"); if (m) m.classList.remove("show"); open(); }, true);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && sheet.classList.contains("on")) close(); });
  document.addEventListener("click", function(e){
    var b = e.target.closest("[data-cx],[data-cxcopy],[data-cxpick],[data-cxmain]"); if (!b) return;
    if (b.dataset.cxmain){ var y = sheet.scrollTop; set("cx-main", b.dataset.cxmain); render(); sheet.scrollTop = y; return; }
    if (b.dataset.cxcopy){ var t = document.getElementById(b.dataset.cxcopy).textContent; navigator.clipboard.writeText(t).then(function(){ b.textContent = "Copied"; }, function(){ b.textContent = "Select and copy"; }); return; }
    if (b.dataset.cxpick){ set("cx-pid", b.dataset.cxpick); set("cx-demo", null); reload(); return; }
    var a = b.dataset.cx;
    if (a === "open") open(); else if (a === "close") close();
    else if (a === "save"){ var v = document.getElementById("cxs-pid").value.trim().toLowerCase(); if (!/^[a-z0-9]{20}$/.test(v)){ b.textContent = "Needs 20 letters and numbers"; return; } set("cx-pid", v); set("cx-demo", null); reload(); }
    else if (a === "name"){ set("cx-name", document.getElementById("cxs-name").value.trim().slice(0, 40)); reload(); }
    else if (a === "link"){ var q = /connect=([a-z0-9]{20})\.([A-Za-z0-9._-]{20,400})/.exec(document.getElementById("cxs-link").value); if (!q) { b.textContent = "That link isn't complete"; return; } useLink(q[1], q[2]); }
    else if (a === "switch") useLink(WEB.other[0], WEB.other[1]);
    else if (a === "forget"){ try { history.replaceState(null, "", location.pathname); } catch(e){} set("cx-scope", null); set("cx-web", null); set("cx-pid", null); set("cx-demo", null); try { Object.keys(localStorage).forEach(function(k){ if (/^(cx-snap-|cx-ais|cx-aitok|cx-allv|cx-gx|cx-brainxd|cx-demo-snap|mc-uh|mc-hist|mc-up|mc-uweeks|mc-vault|mc\.arts)/.test(k)) localStorage.removeItem(k); }); } catch(e){} reload(); }
    else if (a === "mine"){ set("cx-demo", null); reload(); }
    else if (a === "demo"){ set("cx-demo", "1"); reload(); }
    else if (a === "find"){
      var out = document.getElementById("cxs-list"); out.innerHTML = '<p>Looking…</p>';
      projects().then(function(found){
        out.innerHTML = found.length ? '<div class="cxs-row">' + found.map(function(f){ return '<button class="cxs-btn g" type="button" data-cxpick="' + esc(f[0]) + '">' + esc(f[1]) + '</button>'; }).join("") + '</div>' : '<p>No projects found. Make one in step 1, then try again.</p>';
      }, function(err){ out.innerHTML = '<p>' + esc((err && (err.message || err.code)) || "Supabase didn't answer.") + '</p>'; });
    }
  });
  // Usage tabs only for the AIs on your team
  function tabs(){ if (CX.demo) return; var L = null; try { L = JSON.parse(localStorage.getItem("cx-ais") || "null"); } catch(e){} if (L && !Array.isArray(L)) L = L.a || L.list; if (!Array.isArray(L) || !L.length) return;
    ["chatgpt", "gemini", "grok", "deepseek"].forEach(function(k){ var b = document.querySelector('#useg [data-u="' + k + '"]'); if (b) b.style.display = L.some(function(a){ return a.ai === k; }) ? "" : "none"; }); }
  setInterval(tabs, 3000); tabs();
  render(); if (WEB.other || (WEB.on && WEB.conf && !WEB.conf.ok)) open();
})();
