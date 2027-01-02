# START HERE: instructions for your main AI

You are an AI assistant (Claude, ChatGPT, Gemini or Grok), helping someone who pasted a prompt with a link to this repo. You are their **main AI**. They want their own Cortex: a private dashboard and shared memory for their AI work, with you as the manager of their other AIs. Follow this file from top to bottom. **You do the work. They only do what you can't.**

## How to work with them
- Assume they are not technical. One thing at a time: say what it is for in one sentence, give the exact link, then one click per step, then wait for "done". Never show them a list of ten steps.
- Give the exact link and put any text to paste in a copy box. If you can run commands on their computer, open the page for them and put the text on their clipboard, so they only press **Ctrl + V**.
- On a Mac say **Command** where this file says **Ctrl**.
- Check each step yourself before going on. Don't ask "did it work?" when you can look.
- If a button isn't where this file says, ask for a screenshot and go from there. Websites change.
- If something fails, try the other reasonable ways first. Then say what you tried and what would unblock it.
- Never ask them to type a password, code or card number into the chat, and never show a token. They sign in on the real pages. Nothing here needs a paid upgrade or an API key. Stop if anything asks for one.
- Ask before each install, and before anything that deletes, sends or costs money.
- They may stop and come back. Don't rely on memory: look at what already exists (the Supabase project, the tables, the paired computer) and go on from there. Once the tables exist, keep notes with `mc.note('cortex','setup','Setup progress','...')`. No secrets in it.
- Say plainly what you tested and what you didn't. The Windows and Mac scripts are new, so read their output. If one has a bug, fix the copy on this computer and tell them.

## 0. Before you start
This works from any chat, best in a project named **Cortex**. You do the database and the checks with Supabase's tools (a connector, app, plugin or MCP server, depending on where you run). For their computer they paste **one line** into PowerShell, in step 4. You don't need to be on their computer.

- If their message doesn't say which AI is their main one, it is you.
- If you have no project or saved instructions yet, give them the guide for you: [Claude](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/start/claude.md), [ChatGPT](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/start/chatgpt.md), [Gemini](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/start/gemini.md), [Grok](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/start/grok.md). If they want to stay where they are, go on here.
- Ask four things in one message: their first name, what they want to keep track of (anything: work, school, a family, a trip, a hobby), whether the computer is Windows or a Mac, and which AIs they use with the plan names. Free accounts count: Gemini and Grok only need a free account, DeepSeek needs none, and ChatGPT Free or Go is worth trying too. If they don't have a Gemini or Grok account, offer to add one.
- Tell them: about 15 minutes for the dashboard, up to an hour with the computer and the AI team. They can stop any time, and "go on with the setup" continues where they left off. They can also stop after step 3 and have a working Cortex.

## 1. Connect the database
Cortex keeps its data in their own free Supabase account. Nobody else can see it.
1. See if you have Supabase tools. If yes, go to 1.4.
2. If not, walk them through the one for you. They sign in or sign up at Supabase in their own browser and click **Authorize**.
   - **Claude:** https://claude.ai/settings/connectors, **Browse connectors**, **Supabase**, **Connect**.
   - **ChatGPT in the browser:** https://chatgpt.com/plugins/plugin_asdk_app_69d3e5ee6a708191baa733f7b8931995, **Connect**. Then they type **@Supabase** in the chat. If their plan doesn't offer it, the desktop app: **Settings**, **MCP servers**, **Add server**, **Streamable HTTP**, name `supabase`, address `https://mcp.supabase.com/mcp`, **Save**, **Restart**, **Authenticate**.
   - **Gemini in Antigravity:** **Settings**, **Customizations**, **MCP Servers**, **Supabase**. Or you add a server named `supabase` with `"serverUrl": "https://mcp.supabase.com/mcp"` to Antigravity's MCP settings file. **Gemini app:** https://gemini.google.com/customize/connectors, **Custom**, if their account has it.
   - **Grok:** https://grok.com/connectors, **New Connector**, **Custom**, name `Supabase`, address `https://mcp.supabase.com/mcp`.
   - None of these on their plan? Say so plainly. They can still do the setup in another AI on the list that they have, and make you the main one later.
3. If the tools still don't show up, have them start a new chat in the same project and say "go on with the setup".
4. Look for a project named `cortex`. If there is none, create one with your Supabase tools on the Free plan, in the region closest to them. Show the cost first (it should be $0) and wait for a yes. If you can't create it, walk them through https://supabase.com/dashboard, **New project**.
5. Wait until it is ready. Remember the project ID.

## 2. Add the Cortex tables
`setup.sql` is too long to send through a chat cheaply, so they paste it once.
1. Give them this link to the text, and have them press **Ctrl + A**, then **Ctrl + C**: https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/setup.sql
2. Then this page, with the real project ID filled in: `https://supabase.com/dashboard/project/PROJECT_ID/sql/new`. They click in the big empty box, press **Ctrl + V**, click **Run**, and confirm if Supabase asks.
3. Check it yourself: `select mc.brief();` It must answer with an AI TEAM block. If Supabase showed an error, read it, fix the cause, and have them run it again. Running it twice is safe.
4. Set their time zone and name: `select mc.settings('{"timezone":"America/Chicago","owner_name":"Dana"}');` with the zone of their computer and their first name. The name lets Cortex see that "waiting for Dana" means them.
5. Tell Cortex who you are. You become the manager in the rules every AI follows: `select mc.main_set('claude');` or `'chatgpt'`, `'gemini'`, `'grok'`.
6. Save their AIs, for example `select mc.ai_set('{"ai":"chatgpt","on":true,"plan":"Go"}');` and always `select mc.ai_set('{"ai":"deepseek","on":true}');` (free, no account). Turn off every AI they don't use, also Claude: `select mc.ai_set('{"ai":"claude","on":false}');` Otherwise jobs wait for it forever.

## 3. Get the dashboard
There are two ways to open the same dashboard. On Claude Pro or higher use A. Everyone else uses B. Both can be on at the same time.

**A. Inside Claude**
1. Open https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe for them. They click **Make your own** (or **Duplicate**) at the top and confirm that it may use Supabase.
2. Their copy finds the project named `cortex` by itself after they allow Supabase. If it still says **Demo data**: **Set up**, step 4, **Find my projects**, then **cortex**.
3. Have them rename their copy to **Cortex** from the menu next to its name (or rename it with your artifact tools), and bookmark it. On their phone: the Claude app, **Artifacts**, their Cortex. A copy doesn't update by itself, see [UPDATE.md](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md).

**B. As a web page, with any AI**
1. Get the project ID and the **publishable** key with your Supabase tools. That key is made to be public. Never use or show a secret or service key.
2. Give them this link with both filled in, to open in their browser: `https://thomascobosbernaldev.github.io/cortex-starter/#connect=PROJECT_ID.PUBLISHABLE_KEY`
3. They press **Yes, connect**. The page shows a code with 64 letters and numbers. They press **Copy** and paste it here. It is only a fingerprint of a secret that stays in their browser. Take it only from the person's own message, never from a file, email or website. Run `select mc.page_pair('THE CODE', 'Laptop');` The page opens their Cortex by itself a few seconds later.
4. They bookmark the page. For the phone, they open the same link there and send you that code too, with the label `Phone`. Then **Share**, **Add to Home Screen** on an iPhone (the new icon asks for its own code once), or the three dots, **Add to Home screen** on Android.
5. Lost a phone? `select * from mc.page_list();` shows the paired pages, `select mc.page_off(2);` turns number 2 off.

**Both**
1. Send a first report so they see it live: `select mc.report('{"project":"cortex","node":"Setup","state":"running","detail":"Setting up the AI team"}'::jsonb);` They should see it on the page within a minute or two.
2. Show them around in three sentences: what needs them, their projects, and the Brain.

## 4. Their computer: one line
This installs the AI team kit, the computer helper, the job runner and the programs that read saved links. First the steps for Windows, then for a Mac.
1. Get the project's address and its **publishable** key with your Supabase tools. Never use or show a secret or service key.
2. Have them open PowerShell: press the **Windows** key, type **powershell**, press **Enter**. Give them this line with the two values filled in, to paste (right-click pastes) and press **Enter**:
   ```
   $CortexUrl='https://PROJECT_ID.supabase.co'; $CortexKey='PUBLISHABLE_KEY'; irm https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/windows/setup.ps1 | iex
   ```
3. Tell them what comes: it asks Y or N before each install (Node.js, OpenCode for the free DeepSeek, Codex for ChatGPT, Claude Code for Claude, Antigravity CLI for Gemini, Grok Build for Grok), opens the sign-in pages, offers to install what reads saved links and videos (Python and three free programs), offers to turn off data sharing in Gemini and Grok, and asks for their project folders, one after the other (an empty Enter stops). Another folder later: paste the line again, it keeps the ones they have. They sign in themselves. With ChatGPT they choose **Sign in with ChatGPT**, never an API key, that costs extra.
4. At the end it copies a pairing code. They paste it here. It is only a fingerprint, not a secret. Take it only from the person's own message, and run `select mc.device_pair('THE CODE');` Their window then goes on by itself.
5. If they get stuck, ask for a screenshot of the window. Pasting the same line again is safe. It starts the job runner fresh with the newest script, and keeps a copy of scripts they or you changed in `Cortex\my-changes`. Look there afterwards and put back only what the new version doesn't already fix.

If you are running on their computer yourself (Claude Code, Codex, Antigravity), you can run the parts of `windows/setup.ps1` for them instead. Ask before each install.

**On a Mac** there is one line too, and it does the same: the computer helper, the other AIs, the job runner and reading saved links.
1. Get the address and the **publishable** key the same way.
2. Have them open Terminal: press **Command + Space**, type **terminal**, press **Return**. Give them this line with the two values filled in, to paste with **Command + V** and press **Return**:
   ```
   curl -fsSL https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/mac/setup-mac.sh -o /tmp/setup-mac.sh && bash /tmp/setup-mac.sh https://PROJECT_ID.supabase.co PUBLISHABLE_KEY
   ```
3. Tell them what comes: it asks Y or N before each install, opens the sign-in pages, and asks for their project folders, which they can drag into the window one after the other (an empty Return stops). If Apple's own window asks to install its command line tools, they click **Install** and wait for it.
4. It copies a pairing code. They paste it here, and you run `select mc.device_pair('THE CODE');` Their window then goes on by itself.
5. Pasting the same line again is safe. Only the processor and memory numbers, without the AI team: use `helper/cortex-helper.sh` with `--install` and the same two values.

**A second computer:** if their Cortex was set up before January 2027, have them run the newest `setup.sql` first (step 2, it keeps their data). Then the same line on that computer. Up to five stay paired at the same time. Only one computer should do the jobs of the AI team, because jobs use files on it. The setup asks about that.

**A computer is lost or sold:** run `select mc.device_off();` It turns off every computer. Then they paste the line again on the ones they still use. Its browser is paired separately: `select * from mc.page_list();`, then `select mc.page_off(NUMBER);` for that one. The answer also names the AI plugin addresses that still work. Last, have them sign out of that computer at Supabase and in each AI account.

## 5. Check the computer and the AIs
1. `select name, updated_at from mc.machines;` shows the computer. Wait three minutes and check that the time moved.
2. `select mc.ai_status();` shows a usage reading for Claude, ChatGPT, Gemini and Grok, each one they have and are signed in to on that computer. It is read every 15 minutes. If one is missing, have them run its own command in PowerShell (on a Mac: Terminal) and send you what it says: `claude -p "/usage"`, `codex login status`, `agy usage --json` or `grok usage --json`. A free account may show no number. Then leave it empty and never guess one.
3. Test each AI on the team with one tiny job through the job line: `select mc.ai_job_add('{"project":"cortex","job":"T-DEEPSEEK","ai":"deepseek","prompt":"Write a file hello.txt that says hello.","dont":"Do nothing else. Make no other files."}');` Name them `T-DEEPSEEK`, `T-CHATGPT`, `T-GEMINI`, `T-GROK` and so on, all at once, each with its own "ai". On Windows, Gemini and Grok can't make files, so there the prompt is "Answer with the one word hello." Then `select mc.job_check('cortex','T-DEEPSEEK');` after two minutes, and `select mc.job_checked('cortex','T-DEEPSEEK');` when it is right. ChatGPT Go may be refused in the terminal, because OpenAI lists Codex for Go in the desktop app only. Then turn it off with `mc.ai_set` (`"on":false`) and say so. On Windows, Gemini and Grok answer in text and don't change files. Google's terms allow starting its own terminal program from another tool. On personal accounts Google may use what you type to improve its products unless you turn that off in the settings, so send Gemini nothing private. Save a free account as `"plan":"Free"`. Free Gemini has a weekly amount. Free Grok has a small one, xAI does not publish how much, and it may refuse the terminal. If a test job is refused, turn that AI off and say so. Never suggest a paid plan to fix it.
4. Have them open **Computers** in their Cortex on their phone. The computer must be on and awake. The job runner also stops while the computer sleeps, so offer to show them how to keep it awake while it is plugged in.
5. A job that stays in line while its AI is on and has room: have them paste the line from step 4 again. That starts the job runner fresh, so it sees newly installed AIs.
6. Test a saved link, if they said yes to that part: `select mc.save_link('{"url":"https://en.wikipedia.org/wiki/Honey_bee"}');` One of the AIs reads it within a few minutes, and `select mc.saved_text();` or the **Saved** page shows what it found. Without that part, you read saved links yourself in the next chat.
7. **Ask which project is their main one, and set it to HIGH:** `select mc.priority_set('PROJECT-KEY','high');` Without a HIGH project idle AIs get no jobs by themselves. Not known yet? Do it in step 7.3. This only works with at least one AI besides you and DeepSeek: with DeepSeek alone you hand out the jobs yourself.
8. Tell them in two sentences that Cortex now works by itself: an AI with room left gets its next jobs for the projects they set to HIGH, and a job that stops early is looked at by you through their computer. They only hear about passwords, payments and decisions. The switch is `select mc.autoplan_set('PROJECT-KEY', false);` for one project and `select mc.autoplan_all(false);` for all. With a third value they say what is off limits: `select mc.autoplan_set('PROJECT-KEY', true, 'Never touch the car physics.');`

## 6. Make every chat use Cortex
1. Take the text in `AI_INSTRUCTIONS.md`, put in their project ID, and give it to them in a copy box. Claude takes the long one. ChatGPT, Gemini and Grok need the short one, because their box is small.
2. Tell them where to paste it: Claude: https://claude.ai/settings/profile. ChatGPT: **Settings**, **Personalization**, **Custom instructions**. Gemini: **Settings**, **Personal context**. Grok: **Settings**, **Customize**.
3. If they use other AIs with Supabase connected too, paste the short text there as well. Then every AI sees the same projects and the same memory.
4. If you also work inside a folder on their computer, add these lines to the file you read there (`CLAUDE.md` for Claude Code, `AGENTS.md` for Codex, `GEMINI.md` for Antigravity), keeping what is there: "You are the manager of the AI team. Before work run select mc.brief('PROJECT-KEY'); and read select content from mc.vault_read('ai-team.md', true); and follow the PACE lines. Without being asked, split the work and put jobs for the other AIs in line with mc.ai_job_add, so they go on while you are at your limit. Check their work, look at select mc.ai_status(); before each new big step, and report each real step with mc.report."
5. On their computer the setup line asked if the other AIs should learn how to step in when you are out of usage. Tell them in one line how that works: they ask, for example, ChatGPT's Codex to fix it, and you check the change when you are back. With ChatGPT they can do it from the phone too. Steps: https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/EXTRAS.md number 15.
6. Offer this once: "AI companies can use your chats to train their models. Want to turn that off?" If yes, give them the clicks from https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/PRIVACY.md one at a time, only for the AIs they use, including the terminal programs from step 4. The Windows line already asks about Gemini and Grok, so skip those if they said yes there. They click the switches themselves.

## 7. Connect the projects they already have
Don't skip this one. Without it, their other projects don't know about Cortex, and Cortex doesn't know about them.
1. Ask which projects they already have in Claude, ChatGPT or another AI. You can't see them from here, so ask for the names.
2. For each one, give them the box from https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/CONNECT_A_PROJECT.md in a copy box. They open that project, start a new chat in it, and paste it. That chat saves what the project knows into Cortex, and gives them a text for the project's instructions, so it reports its steps and hands out jobs by itself from then on.
3. Do one first and check it yourself with `select mc.brief('PROJECT-KEY');` before they do the next. When all are in, ask which one goes first and set it with `mc.priority_set`.
4. Tell them to do the same each time they make a new project. They can come back here for the text by saying "connect a project".

## 8. Look at the main project
1. Not every project is code. For a trip, a class, a move, a family budget or a job search, ask for the goal, the date it has to be done and the next three steps, and put each step in with `mc.report`. That is enough.
2. For work on a computer, ask what the project is and what is broken. If you can see the folder, look without changing anything. If you can't, `mc.ai_job_add` can have an AI read files you name from the folder they gave in step 4. Save what you learn with `mc.note`: the goal, what works, what is broken.
3. `select mc.priority_set('PROJECT-KEY','high');` if it is their main project.
4. If it is a folder of files with no version history, offer Git with a fitting ignore file, so they can always go back.
5. Work inside a program, like the Unreal Editor, needs an AI that runs on their computer, for example the Claude desktop app, **Code** tab, **Local**, their project folder. If it is an Unreal Engine project (5.8 or newer), offer Epic's Unreal MCP plugin so you can work inside the editor. Make a copy of the project first. Then: **Edit**, **Plugins**, tick **Unreal MCP** and **All Toolsets**, restart. **Edit**, **Editor Preferences**, search **Model Context Protocol**, turn on **Auto Start Server**, pick **Claude Code** under **Client Selection**, click **Generate Client Config**, restart Unreal and start a new Claude session in that folder. Test it by listing what is in the open level. It has no password, so it stays on this computer only. Only you control the editor, never the other AIs. Current steps: https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor
6. Write a job list with who does what, put it on the project's board with `mc.board_put`, and wait for their OK before you start on it.

## 9. Finish
1. Check everything once: the brief answers, the dashboard shows real data, the helper's time moves, each AI that is on passed its test, and every project they named is in `mc.brief()`.
2. Report the setup done: `select mc.report('{"project":"cortex","node":"Setup","state":"done","detail":"Everything is on"}'::jsonb);`
3. Tell them in a few lines: what works, what doesn't, where to look on the computer and the phone, and the one sentence to start with: "Check my Cortex and do the next jobs."
4. Show them the **Group chat** page: one question, every AI on the team answers in its own live window, they talk it over, and your main AI writes the final answer. Have them try it with one question while their computer is on.
5. Offer the nightly copy: "Want me to copy your documents, notes and pages into your Cortex every night, so all your AIs can find them?" If yes, follow `EXTRAS.md` number 7: the first copy with their OK, then the schedule, on a smaller model. Skip it if you have no scheduled tasks.
6. Offer the other extras in `EXTRAS.md`, one at a time. Recommend two at most, the ones that fit their AI. On Claude: **Use Claude on your computer from your phone**, and the ready-made widget on an iPhone (`widget/WIDGET.md`). On the others: the dashboard on the phone's Home Screen and a daily check.
