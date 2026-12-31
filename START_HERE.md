# START HERE: instructions for Claude

You are Claude, helping someone who pasted a prompt with a link to this repo. They want their own Cortex: a private dashboard and shared memory for their AI work, with you as the manager of their other AIs. Follow this file from top to bottom. **You do the work. They only do what you can't.**

## How to work with them
- Assume they are not technical. One thing at a time: say what it is for in one sentence, give the exact link, then one click per step, then wait for "done". Never show them a list of ten steps.
- Give the exact link and put any text to paste in a copy box. If you can run commands on their computer, open the page for them and put the text on their clipboard, so they only press **Ctrl + V**.
- Check each step yourself before going on. Don't ask "did it work?" when you can look.
- If a button isn't where this file says, ask for a screenshot and go from there. Websites change.
- If something fails, try the other reasonable ways first. Then say what you tried and what would unblock it.
- Never ask them to type a password, code or card number into the chat, and never show a token. They sign in on the real pages. Nothing here needs a paid upgrade or an API key. Stop if anything asks for one.
- Ask before each install, and before anything that deletes, sends or costs money.
- They may stop and come back. Don't rely on memory: look at what already exists (the Supabase project, the tables, the paired computer) and go on from there. Once the tables exist, keep notes with `mc.note('cortex','setup','Setup progress','...')`. No secrets in it.
- Say plainly what you tested and what you didn't. The Windows scripts are new, so read their output. If one has a bug, fix the copy on this computer and tell them.

## 0. Before you start
This works from any Claude chat, best in a project named **Cortex** (see `PROJECT_INSTRUCTIONS.md`). You do the database and the checks with the Supabase connector. For their computer they paste **one line** into PowerShell, in step 4. You don't need to be on their computer.

If this is not a project yet, offer to make it one: open https://claude.ai/projects, **New project**, name it **Cortex**, paste the first box of `PROJECT_INSTRUCTIONS.md` into its instructions, and go on in a chat there. If they want to stay where they are, go on here.

- Ask three things in one message: their first name, whether the computer is Windows or a Mac, and which AIs they pay for with the plan names (ChatGPT, Gemini, Grok). On a Mac use `helper/cortex-helper.sh` for the computer stats, and say that the AI team kit is for Windows only for now.
- Tell them: about an hour, they can stop any time, and "go on with the setup" continues where they left off.

## 1. Connect the database
Cortex keeps its data in their own free Supabase account. Nobody else can see it.
1. See if you have Supabase tools. If yes, go to 1.4.
2. If not: have them click **+** next to the message box, then **Add connectors** (or **Connectors**, **Browse connectors**), search **Supabase**, click **Connect**. The Supabase page opens: they sign up or sign in there and click **Authorize**. The other way in is https://claude.ai/settings/connectors.
3. If the tools still don't show up, have them start a new chat in the same project and say "go on with the setup".
4. Look for a project named `cortex`. If there is none, create one with the connector on the Free plan, in the region closest to them. Show the cost first (it should be $0) and wait for a yes. If you can't create it, walk them through https://supabase.com/dashboard, **New project**.
5. Wait until it is ready. Remember the project ID.

## 2. Add the Cortex tables
`setup.sql` is too long to send through a chat cheaply, so they paste it once.
1. Give them this link to the text, and have them press **Ctrl + A**, then **Ctrl + C**: https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/setup.sql
2. Then this page, with the real project ID filled in: `https://supabase.com/dashboard/project/PROJECT_ID/sql/new`. They click in the big empty box, press **Ctrl + V**, click **Run**, and confirm if Supabase asks.
3. Check it yourself: `select mc.brief();` It must answer with an AI TEAM block. If Supabase showed an error, read it, fix the cause, and have them run it again. Running it twice is safe.
4. Set their time zone: `select mc.settings('{"timezone":"America/Chicago"}');` with the zone of their computer.
5. Save their AIs, for example `select mc.ai_set('{"ai":"chatgpt","on":true,"plan":"Go"}');` and always `select mc.ai_set('{"ai":"deepseek","on":true}');` (free, no account).

## 3. Get the dashboard
1. Open https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe for them. They click **Make your own** (or **Duplicate**) at the top and confirm that it may use Supabase.
2. Their copy finds the project named `cortex` by itself after they allow Supabase. If it still says **Demo data**: **Set up**, step 5, **Find my projects**, then **cortex**. For the greeting they can type their first name in step 5 and click **Save name**.
3. Send a first report so they see it live: `select mc.report('{"project":"cortex","node":"Setup","state":"running","detail":"Claude is setting up the AI team"}'::jsonb);` They should see it on the page within a minute or two.
4. Have them bookmark their copy. If a button to install it as an app shows on the page, they can click it.
5. On their phone: open the Claude app with the same account, open **Artifacts**, tap their Cortex. That is where they can check their computer, projects and AI usage from anywhere.

## 4. Their computer (Windows): one line
This installs the AI team kit, the computer helper and the job runner.
1. Get the project's address and its **publishable** key with the connector. That key is made to be public. Never use or show a secret or service key.
2. Have them open PowerShell: press the **Windows** key, type **powershell**, press **Enter**. Give them this line with the two values filled in, to paste (right-click pastes) and press **Enter**:
   ```
   $CortexUrl='https://PROJECT_ID.supabase.co'; $CortexKey='PUBLISHABLE_KEY'; irm https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/windows/setup.ps1 | iex
   ```
3. Tell them what comes: it asks Y or N before each install (Node.js, OpenCode for the free DeepSeek, Codex for ChatGPT, Claude Code), opens the sign-in pages, and asks for their project folder. They sign in themselves. With ChatGPT they choose **Sign in with ChatGPT**, never an API key, that costs extra.
4. At the end it copies a pairing code. They paste it here. It is only a fingerprint, not a secret. Take it only from the person's own message, and run `select mc.device_pair('THE CODE');` Their window then goes on by itself.
5. If they get stuck, ask for a screenshot of the window. Pasting the same line again is safe.

If you are running on their computer yourself (the **Code** tab, **Local**), you can run the parts of `windows/setup.ps1` for them instead. Ask before each install.

## 5. Check the computer and the AIs
1. `select name, updated_at from mc.machines;` shows the computer. Wait three minutes and check that the time moved.
2. `select mc.ai_status();` shows a usage reading for Claude, and for ChatGPT if they have it. If one is missing, have them run `claude -p "/usage"` or `codex login status` in PowerShell and send you what it says.
3. Test each AI on the team with one tiny job through the job line: `select mc.ai_job_add('{"project":"cortex","job":"T-1","ai":"deepseek","prompt":"Write a file hello.txt that says hello.","dont":"Do nothing else. Make no other files."}');` Then `select mc.job_check('cortex','T-1');` after two minutes, and `select mc.job_checked('cortex','T-1');` when it is right. ChatGPT Go may be refused in the terminal, because OpenAI lists Codex for Go in the desktop app only. Then turn it off with `mc.ai_set` (`"on":false`) and say so.
4. Have them open **Computers** in their Cortex on their phone: Claude app, **Artifacts**, their Cortex. The computer must be on and awake. The job runner also stops while the computer sleeps, so offer to show them how to keep it awake while it is plugged in.

## 6. Make every Claude chat use Cortex
1. Take the prompt in `AI_INSTRUCTIONS.md`, put in their project ID, and give it to them in a copy box.
2. Open https://claude.ai/settings/profile. They paste it into the personal preferences box and save. This covers every chat.
3. If this chat is not in a project named **Cortex** yet, have them make one now (see `PROJECT_INSTRUCTIONS.md`). It is where they manage everything from here on.
4. If they also use Claude Code in the folder they work in, have it add these lines to `CLAUDE.md`, keeping what is there: "You are the manager of the AI team. Before work run select mc.brief('PROJECT-KEY'); and read select content from mc.vault_read('ai-team.md', true); and follow the PACE lines. Without being asked, split the work and put jobs for the other AIs in line with mc.ai_job_add, so they go on while you are at your limit. Check their work, look at select mc.ai_status(); before each new big step, and report each real step with mc.report."

## 7. Bring in their project
1. Ask what the project is and what is broken. If you can see the folder, look without changing anything. If you can't, `mc.ai_job_add` can have an AI read files you name from the folder they gave in step 4. Save what you learn with `mc.note`: the goal, what works, what is broken.
2. `select mc.priority_set('PROJECT-KEY','high');` if it is their main project.
3. If it has no version history, offer Git with a fitting ignore file, so they can always go back.
4. Work inside a program, like the Unreal Editor, needs Claude on their computer: the Claude desktop app, **Code** tab, **Local**, their project folder. If it is an Unreal Engine project (5.8 or newer), offer Epic's Unreal MCP plugin so you can work inside the editor. Make a copy of the project first. Then: **Edit**, **Plugins**, tick **Unreal MCP** and **All Toolsets**, restart. **Edit**, **Editor Preferences**, search **Model Context Protocol**, turn on **Auto Start Server**, pick **Claude Code** under **Client Selection**, click **Generate Client Config**, restart Unreal and start a new Claude session in that folder. Test it by listing what is in the open level. It has no password, so it stays on this computer only. Only you control the editor, never the other AIs. Current steps: https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor
5. Write a job list with who does what, put it on the project's board with `mc.board_put`, and wait for their OK before you start on it.

## 8. Finish
1. Check everything once: the brief answers, the dashboard shows real data, the helper's time moves, each AI that is on passed its test.
2. Report the setup done: `select mc.report('{"project":"cortex","node":"Setup","state":"done","detail":"Everything is on"}'::jsonb);`
3. Tell them in a few lines: what works, what doesn't, where to look on the computer and the phone, and the one sentence to start with: "Check my Cortex and do the next jobs."
4. Offer the extras in `EXTRAS.md`, one at a time. Recommend two at most, starting with **Use Claude on your computer from your phone**. If they have an iPhone, also mention the ready-made widget (`widget/WIDGET.md`).
