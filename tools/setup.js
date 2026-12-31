// Cortex starter: demo banner and step-by-step setup sheet. Injected after the dashboard by tools/sanitize.py.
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
    "@media (max-width:980px){.cxs-bar{bottom:calc(96px + env(safe-area-inset-bottom));white-space:nowrap}.cxs-long{display:none}}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.className = "cxs-bar";
  var scrim = document.createElement("div"); scrim.className = "cxs-scrim";
  var sheet = document.createElement("aside"); sheet.className = "cxs-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Set up Cortex");
  document.body.appendChild(bar); document.body.appendChild(scrim); document.body.appendChild(sheet);

  function copyBox(id, text){ return '<div class="cxs-copy"><pre id="' + id + '">' + esc(text) + '</pre><button class="cxs-btn g" type="button" data-cxcopy="' + id + '">Copy</button></div>'; }
  function fnPrompt(){
    var ref = myPid || "YOUR_PROJECT_ID";
    return "Use the Supabase connector's deploy_edge_function tool to deploy two Edge Functions to my project " + ref + ", then tell me when both are live.\n" +
      "For each: entrypoint index.ts, verify_jwt false (a key in the address is the lock). Use each file exactly as given.\n\n" +
      "1. Name: cortex-mcp. index.ts:\n\n" + (window.CX_FN_SRC || "(see supabase/functions/cortex-mcp/index.ts in the Cortex starter repo)") +
      "\n\n2. Name: cortex-capture. index.ts:\n\n" + (window.CX_CAP_SRC || "(see supabase/functions/cortex-capture/index.ts in the Cortex starter repo)");
  }
  function aiPrompt(){
    var ref = myPid || "YOUR_PROJECT_ID";
    return "I use Cortex, my status hub. It lives in my Supabase project " + ref + " (schema mc). Use the Supabase connector's execute_sql tool.\n" +
      "1. Before working on any of my projects, run: select mc.brief(); and for one project: select mc.brief('PROJECT_KEY');\n" +
      "2. When you start, finish or fail a real piece of work, or need me, report it once:\n" +
      "   select mc.report('{\"project\":\"PROJECT_KEY\",\"node\":\"SHORT_STEP_NAME\",\"state\":\"running|waiting|done|error\",\"detail\":\"a few plain words\",\"via\":\"app\"}'::jsonb);\n" +
      "   When waiting on me, add \"where\": the app and path to this chat, like \"Claude app > Projects > NAME > CHAT\".\n" +
      "3. Save lasting facts about a project: select mc.note('PROJECT_KEY','short-id','Title','one or two lines');\n" +
      "4. You are the manager of my AI team. For anything bigger than a quick question, run select mc.ai_status(); and read select content from mc.vault_read('ai-team.md', true); then follow both: hand jobs to the other AIs when it saves Claude usage, use the terminal kit and not a browser, check their work before using it, and use each AI's limit up before it resets.\n" +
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
    return "Set up my Cortex AI team on this Windows computer. My Cortex is my Supabase project " + ref + " (schema mc), reached with the Supabase connector. If the connector is missing in this chat, stop and tell me how to add it with the + next to the message box.\n" +
      "I am not technical. Do the work yourself, ask me before each install, and never ask me to type a password or code into this chat: when a sign-in is needed, open its own window and wait.\n" +
      "1. Ask me which AIs I pay for besides Claude, and each plan's name. Save them, for example: select mc.ai_set('{\"ai\":\"chatgpt\",\"on\":true,\"plan\":\"Go\"}');  DeepSeek through OpenCode is free: select mc.ai_set('{\"ai\":\"deepseek\",\"on\":true}');\n" +
      "2. Make the folder Cortex in my user folder. Save the two files below there as ask-ai.ps1 and cortex-helper.ps1, exactly as given.\n" +
      "3. Check that Node.js is installed (winget install OpenJS.NodeJS.LTS if not). Then: npm install -g opencode-ai, and if I have ChatGPT: npm install -g @openai/codex, then run codex login in a new window for me to sign in with ChatGPT. Never use an API key: that costs extra.\n" +
      "4. Install Claude Code for the terminal too (irm https://claude.ai/install.ps1 | iex), open it once in a new window and let me sign in with my Claude plan. The helper uses it only to read how much of my plan is used, which costs nothing.\n" +
      "5. Turn on the computer helper: get my project's publishable key with the connector, run select mc.new_device_token(); and use both once in: powershell -ExecutionPolicy Bypass -File cortex-helper.ps1 -Install -Url https://" + ref + ".supabase.co -Key KEY -Token TOKEN. Don't show me the token. It must say usage was read for claude, and for chatgpt if I have it. If one is missing, run that program's usage check, see what it prints, and fix the helper on this computer.\n" +
      "6. Set my time zone: select mc.settings('{\"timezone\":\"" + Intl.DateTimeFormat().resolvedOptions().timeZone + "\"}');\n" +
      "7. Test each AI with one tiny job (write a text file that says hello) through ask-ai.ps1, run the Count it lines it prints, and tell me which ones work. If ChatGPT's plan refuses Codex in the terminal, turn it off with mc.ai_set and tell me.\n" +
      "8. Add these lines to CLAUDE.md in my project folder, keeping what is there: You are the manager of the AI team. Before work run select mc.brief(); and read select content from mc.vault_read('ai-team.md', true); and follow the PACE lines. Without being asked, split the work and hand jobs to the other AIs in the terminal with the ask-ai.ps1 kit in my user folder's Cortex folder, in the background, more than one at once when they don't touch the same files. Check their work, look at select mc.ai_status(); before each new big step, and report each real step with mc.report.\n\n" +
      "===== ask-ai.ps1 =====\n" + (window.CX_ASK_SRC || "(windows/ask-ai.ps1 in the Cortex starter repo)") + "\n===== end of ask-ai.ps1 =====\n\n===== cortex-helper.ps1 =====\n" + (window.CX_WIN_SRC || "(windows/cortex-helper.ps1 in the Cortex starter repo)") + "\n===== end of cortex-helper.ps1 =====";
  }
  function easyPrompt(){
    return "Set up my own Cortex on this computer. Read START_HERE.md in https://github.com/ThomasCobosBernalDev/cortex-starter and follow it from top to bottom.\n" +
      "Do everything you can yourself. For the parts only I can do, walk me through one click at a time and wait for me. I am not technical.";
  }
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
  function step(n, title, body){ return '<div class="cxs-step"><div class="cxs-n">' + n + '</div><div><h3>' + esc(title) + '</h3>' + body + '</div></div>'; }
  function render(){
    bar.innerHTML = CX.demo
      ? '<span class="d"></span><span><b>Demo data.</b><span class="cxs-long"> Make it yours in about 15 minutes.</span></span><button class="cxs-btn" type="button" data-cx="open">Set up</button>'
      : '<span class="d" style="background:var(--green,#4ee597)"></span><span>Your database: <b>' + esc(CX.pid) + '</b></span><button class="cxs-btn g" type="button" data-cx="open">Setup</button>';
    bar.style.display = CX.demo || sheet.classList.contains("on") ? "" : "none";
    var own = !!real;
    sheet.innerHTML = '<button class="cxs-x" type="button" data-cx="close" aria-label="Close">×</button><h2>Make Cortex yours</h2>' +
      '<p>About 15 minutes, no coding. You need a free Supabase account and Claude. Everything stays in your own database: nobody else, including whoever shared this page, can see it.</p>' +
      '<div class="cxs-step"><div class="cxs-n">★</div><div><h3>Easiest: let Claude do it</h3><p>In the Claude desktop app open the <b>Code</b> tab, choose <b>Local</b>, open a new folder named <b>Cortex</b>, and paste this. Claude sets it up and walks you through the few clicks it can\'t do. The steps below are for doing it by hand.</p>' + copyBox("cxs-easy", easyPrompt()) + '</div></div>' +
      step(1, "Get your own copy of this page", own
        ? '<p>This copy can reach your Claude connectors, so you are already in your own copy. Go to step 2.</p>'
        : '<p>A shared page can\'t use <i>your</i> connectors, so first make your own private copy.</p><ol><li>On this page in Claude, tap <b>Make your own</b> or <b>Duplicate</b> at the top of the page.</li><li>If Claude asks you to confirm, check that it uses Supabase, then confirm.</li><li>Open your copy and carry on from step 2 there.</li></ol>') +
      step(2, "Make a free Supabase database", '<ol><li>Go to <a href="https://supabase.com/dashboard/sign-up" target="_blank" rel="noopener">supabase.com/dashboard/sign-up</a> and sign up.</li><li>Click <b>New project</b>, name it <b>cortex</b>, make up a database password (keep it in your password manager), pick the region nearest you, keep the <b>Free</b> plan, click <b>Create new project</b>.</li><li>Wait about a minute until it is ready.</li></ol>') +
      step(3, "Connect Supabase to Claude", '<ol><li>Open <a href="https://claude.ai/settings/connectors" target="_blank" rel="noopener">claude.ai/settings/connectors</a>.</li><li>Click <b>Browse connectors</b>, search <b>Supabase</b>, click <b>Connect</b>, sign in and click <b>Authorize</b>.</li></ol>') +
      step(4, "Add the Cortex tables", '<ol><li>In Supabase, open your <b>cortex</b> project, then <b>SQL Editor</b> in the left bar.</li><li>Click <b>New query</b>, paste the setup script, click <b>Run</b>. It should say Success.</li></ol>' +
        (window.CX_SETUP_SQL ? '<details><summary style="cursor:pointer;color:var(--green,#4ee597);font-weight:600">Show the setup script</summary>' + copyBox("cxs-sql", window.CX_SETUP_SQL) + '</details>' : '<p>The setup script is <b>setup.sql</b> in the GitHub repo.</p>')) +
      step(5, "Point this page at your database", '<p>Tap <b>Find my projects</b> and pick <b>cortex</b>, or paste the project ID (the code after <b>/project/</b> in your Supabase web address).</p>' +
        '<div class="cxs-row"><input class="cxs-in" id="cxs-pid" placeholder="Project ID" value="' + esc(myPid) + '" autocomplete="off" spellcheck="false"><button class="cxs-btn" type="button" data-cx="save">Connect</button><button class="cxs-btn g" type="button" data-cx="find"' + (own ? '' : ' disabled') + '>Find my projects</button></div><div id="cxs-list"></div>' +
        '<div class="cxs-row"><input class="cxs-in" id="cxs-name" placeholder="Your first name, for the greeting" value="' + esc(CX.name) + '"><button class="cxs-btn g" type="button" data-cx="name">Save name</button></div>' +
        (CX.demo ? '' : '<div class="cxs-row"><button class="cxs-btn g" type="button" data-cx="demo">Show the demo instead</button></div>')) +
      step(6, "Tell your AIs to report here", '<p>Paste this into the instructions of each Claude project you use, or into <a href="https://claude.ai/settings/profile" target="_blank" rel="noopener">your profile preferences</a> to cover every chat:</p>' + copyBox("cxs-ai", aiPrompt()) +
        '<p>From then on every real step shows up here: what is running, what is done, and what is waiting on you.</p>') +
      step(7, "Add the AI team and your computer", '<p>This part is for Windows. In the Claude desktop app open the <b>Code</b> tab, pick the folder you work in, and paste this. Claude installs the team kit, asks you before each install, and tests it:</p>' + copyBox("cxs-team", teamPrompt()) +
        '<p>After that, <b>Usage</b> shows how much of each AI is used and <b>Computers</b> shows your computer.</p>') +
      step(8, "Optional: AI plugins and phone capture", '<p>Two small add-ons in Supabase. The <b>AI plugins</b> tab gives ChatGPT, Gemini, Cursor and others their own address into your Cortex notes. <b>Phone capture</b> (on the <b>Add a chat</b> page) lets a phone Shortcut save a note to your Cortex list, which your AIs can read. Paste this into a Claude chat that has the Supabase connector, and Claude installs both for you:</p>' + copyBox("cxs-fn", fnPrompt()) +
        '<p>Then open the <b>AI plugins</b> tab, pick an AI and tap <b>Make my address</b>. For your phone, open <b>Add a chat</b> and follow the phone capture card.</p>');
  }
  function open(){ sheet.classList.add("on"); scrim.classList.add("on"); render(); }
  function close(){ sheet.classList.remove("on"); scrim.classList.remove("on"); render(); }
  function reload(){ location.reload(); }
  scrim.addEventListener("click", close);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && sheet.classList.contains("on")) close(); });
  document.addEventListener("click", function(e){
    var b = e.target.closest("[data-cx],[data-cxcopy],[data-cxpick]"); if (!b) return;
    if (b.dataset.cxcopy){ var t = document.getElementById(b.dataset.cxcopy).textContent; navigator.clipboard.writeText(t).then(function(){ b.textContent = "Copied"; }, function(){ b.textContent = "Select and copy"; }); return; }
    if (b.dataset.cxpick){ set("cx-pid", b.dataset.cxpick); set("cx-demo", null); reload(); return; }
    var a = b.dataset.cx;
    if (a === "open") open(); else if (a === "close") close();
    else if (a === "save"){ var v = document.getElementById("cxs-pid").value.trim().toLowerCase(); if (!/^[a-z0-9]{20}$/.test(v)){ b.textContent = "Needs 20 letters and numbers"; return; } set("cx-pid", v); set("cx-demo", null); reload(); }
    else if (a === "name"){ set("cx-name", document.getElementById("cxs-name").value.trim().slice(0, 40)); reload(); }
    else if (a === "demo"){ set("cx-demo", "1"); reload(); }
    else if (a === "find"){
      var out = document.getElementById("cxs-list"); out.innerHTML = '<p>Looking…</p>';
      projects().then(function(found){
        out.innerHTML = found.length ? '<div class="cxs-row">' + found.map(function(f){ return '<button class="cxs-btn g" type="button" data-cxpick="' + esc(f[0]) + '">' + esc(f[1]) + '</button>'; }).join("") + '</div>' : '<p>No projects found. Make one in step 2, then try again.</p>';
      }, function(err){ out.innerHTML = '<p>' + esc((err && (err.message || err.code)) || "Supabase didn't answer.") + '</p>'; });
    }
  });
  // Usage tabs only for the AIs on your team
  function tabs(){ if (CX.demo) return; var L = null; try { L = JSON.parse(localStorage.getItem("cx-ais") || "null"); } catch(e){} if (L && !Array.isArray(L)) L = L.a || L.list; if (!Array.isArray(L) || !L.length) return;
    ["chatgpt", "gemini", "grok", "deepseek"].forEach(function(k){ var b = document.querySelector('#useg [data-u="' + k + '"]'); if (b) b.style.display = L.some(function(a){ return a.ai === k; }) ? "" : "none"; }); }
  setInterval(tabs, 3000); tabs();
  render();
})();
