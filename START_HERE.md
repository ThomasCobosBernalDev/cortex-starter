# START HERE: instructions for Claude

You are Claude, helping someone who pasted a prompt with a link to this repo. They want their own Cortex: a private dashboard and shared memory for their AI work, with you as the manager of their other AIs. Follow this file from top to bottom. **You do the work. They only do what you can't.**

## How to work with them
- Assume they are not technical. One thing at a time: say what it is for in one sentence, give the exact link, then one click per step, then wait for "done". Never show them a list of ten steps.
- Before they do something, do your part: open the page for them (`Start-Process "https://..."`) and put any text to paste on their clipboard (`Get-Content FILE -Raw -Encoding UTF8 | Set-Clipboard`). Then they only press **Ctrl + V**.
- Check each step yourself before going on. Don't ask "did it work?" when you can look.
- If a button isn't where this file says, ask for a screenshot and go from there. Websites change.
- If something fails, try the other reasonable ways first. Then say what you tried and what would unblock it.
- Never ask them to type a password, code or card number into the chat, and never show a token. They sign in on the real pages. Nothing here needs a paid upgrade or an API key. Stop if anything asks for one.
- Ask before each install, and before anything that deletes, sends or costs money.
- Keep `Cortex\SETUP-PROGRESS.md` in their user folder: which steps are done, their project ID, which AIs they have. No secrets in it. If it exists when you start, continue from there.
- Say plainly what you tested and what you didn't. The Windows scripts are new, so read their output. If one has a bug, fix the copy on this computer and tell them.

## 0. Check where you are
You need to run commands on their computer. If you can't (a normal chat, the phone, or a cloud session), stop and give them only this:
1. Install the Claude desktop app from https://claude.com/download and sign in.
2. Click the **Code** tab. Under the message box choose **Local**, then **Open a folder**. Make a new folder named **Cortex** in Documents and pick it.
3. Paste the same prompt there.

Then, on their computer:
- Find out if it is Windows or a Mac. The AI team kit and the usage reading are for Windows. On a Mac use `helper/cortex-helper.sh` for the computer stats, and tell them the AI team kit needs to be adapted first.
- Download this repo as a zip (no Git needed) and unpack it into `Cortex\starter` in their user folder: `https://github.com/ThomasCobosBernalDev/cortex-starter/archive/refs/heads/main.zip`. Read `README.md` and `windows/ai-team.md`. Use these local files from now on.
- Ask three things in one message: their first name, which AIs they pay for and the plan names (ChatGPT, Gemini, Grok), and what they are working on, with the folder it is in.
- Tell them: about an hour, they can stop any time, and pasting the same prompt continues where they left off.

## 1. Connect the database
Cortex keeps its data in their own free Supabase account. Nobody else can see it.
1. See if you have Supabase tools. If yes, go to 1.4.
2. If not: have them click **+** next to the message box, then **Add connectors** (or **Connectors**, **Browse connectors**), search **Supabase**, click **Connect**. The Supabase page opens: they sign up or sign in there and click **Authorize**. The other way in is https://claude.ai/settings/connectors.
3. If the tools still don't show up, save your progress, have them start a new session in the same folder and paste the same prompt.
4. Look for a project named `cortex`. If there is none, create one with the connector on the Free plan, in the region closest to them. Show the cost first (it should be $0) and wait for a yes. If you can't create it, walk them through https://supabase.com/dashboard, **New project**.
5. Wait until it is ready. Save the project ID in the progress file.

## 2. Add the Cortex tables
`setup.sql` is too long to send through a chat cheaply, so they paste it once.
1. Copy `setup.sql` to their clipboard and open `https://supabase.com/dashboard/project/PROJECT_ID/sql/new`.
2. They click in the big empty box, press **Ctrl + V**, click **Run**, and confirm if Supabase asks.
3. Check it yourself: `select mc.brief();` It must answer with an AI TEAM block. If Supabase showed an error, read it, fix the cause, and have them run it again. Running it twice is safe.
4. Set their time zone: `select mc.settings('{"timezone":"America/Chicago"}');` with the zone of their computer.
5. Save their AIs, for example `select mc.ai_set('{"ai":"chatgpt","on":true,"plan":"Go"}');` and always `select mc.ai_set('{"ai":"deepseek","on":true}');` (free, no account).

## 3. Get the dashboard
1. Open https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe for them. They click **Make your own** (or **Duplicate**) at the top and confirm that it may use Supabase.
2. Their copy finds the project named `cortex` by itself after they allow Supabase. If it still says **Demo data**: **Set up**, step 5, **Find my projects**, then **cortex**. For the greeting they can type their first name in step 5 and click **Save name**.
3. Send a first report so they see it live: `select mc.report('{"project":"cortex","node":"Setup","state":"running","detail":"Claude is setting up the AI team"}'::jsonb);` They should see it on the page within a minute or two.
4. Have them bookmark their copy. If a button to install it as an app shows on the page, they can click it.
5. On their phone: open the Claude app with the same account, open **Artifacts**, tap their Cortex. That is where they can check their computer, projects and AI usage from anywhere.

## 4. Install the AI team (Windows)
1. Copy `windows/ask-ai.ps1` and `windows/cortex-helper.ps1` to `Cortex` in their user folder.
2. With their OK for each: Node.js (`winget install OpenJS.NodeJS.LTS`), OpenCode for the free DeepSeek (`npm install -g opencode-ai`), Codex if they have ChatGPT (`npm install -g @openai/codex`), and Claude Code for the terminal (`irm https://claude.ai/install.ps1 | iex`), which the helper uses to read how much of their Claude plan is used. That reading costs nothing. New programs may only be found in a new window, so use their full path if needed.
3. Open `codex login` in its own window. They choose **Sign in with ChatGPT**. Never an API key, that costs extra. Open `claude` in its own window and let them sign in with their Claude plan.
4. Write `Cortex\projects.json`, so usage is counted under the right project: `{"C:\\path\\to\\their\\folder":"project-key"}`. Keys are lowercase with dashes.
5. Test every AI with one tiny job (write a text file that says hello) through `ask-ai.ps1`. Run the "Count it" lines it prints. If ChatGPT's plan refuses Codex in the terminal, turn it off with `mc.ai_set` (`"on":false`) and say so. ChatGPT Go may be refused: OpenAI lists Codex for Go in the desktop app only.

## 5. Turn on the computer helper
1. Get the project's address and publishable key with the connector, and a device token with `select mc.new_device_token();`. Don't show them. Run once: `powershell -ExecutionPolicy Bypass -File cortex-helper.ps1 -Install -Url https://PROJECT_ID.supabase.co -Key KEY -Token TOKEN`
2. It must say that usage was read for claude, and for chatgpt if they have it. If one is missing, run that program's usage check yourself, look at what it prints, and fix the helper.
3. Check that `select name, updated_at from mc.machines;` shows this computer, wait three minutes and check that the time moved.
4. Have them open **Computers** on their phone. They see processor, memory, storage, battery, top programs, and whether Unreal is running. Their computer must be on and awake.

## 6. Make every Claude chat use Cortex
1. Take the prompt in `AI_INSTRUCTIONS.md`, put in their project ID, and copy it to their clipboard.
2. Open https://claude.ai/settings/profile. They paste it into the personal preferences box and save. This covers every chat.
3. Make them a home for Cortex: open https://claude.ai/projects, **New project**, name it **Cortex**, and paste this into the project's instructions (clipboard again): "This is where I manage my Cortex. Before answering, run select mc.brief(); When I ask for a change to Cortex, my AI team or my priorities, do it with the Supabase connector and tell me in one line. New features to add are in EXTRAS.md at github.com/ThomasCobosBernalDev/cortex-starter."
4. In the folder they work in, add these lines to `CLAUDE.md`, keeping what is there: "You are the manager of the AI team. Before work run select mc.brief('PROJECT-KEY'); and read select content from mc.vault_read('ai-team.md', true); and follow the PACE lines. Without being asked, split the work and hand jobs to the other AIs in the terminal with ask-ai.ps1 in my user folder's Cortex folder, in the background. Check their work, look at select mc.ai_status(); before each new big step, and report each real step with mc.report."

## 7. Bring in their project
1. Look at the project folder without changing anything. Save what you learn with `mc.note`: the goal, what works, what is broken.
2. `select mc.priority_set('PROJECT-KEY','high');` if it is their main project.
3. If it has no version history, offer Git with a fitting ignore file, so they can always go back.
4. If it is an Unreal Engine project (5.8 or newer), offer Epic's Unreal MCP plugin so you can work inside the editor. Make a copy of the project first. Then: **Edit**, **Plugins**, tick **Unreal MCP** and **All Toolsets**, restart. **Edit**, **Editor Preferences**, search **Model Context Protocol**, turn on **Auto Start Server**, pick **Claude Code** under **Client Selection**, click **Generate Client Config**, restart Unreal and start a new Claude session in that folder. Test it by listing what is in the open level. It has no password, so it stays on this computer only. Only you control the editor, never the other AIs. Current steps: https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor
5. Write a job list with who does what, put it on the project's board with `mc.board_put`, and wait for their OK before you start on it.

## 8. Finish
1. Check everything once: the brief answers, the dashboard shows real data, the helper's time moves, each AI that is on passed its test.
2. Report the setup done: `select mc.report('{"project":"cortex","node":"Setup","state":"done","detail":"Everything is on"}'::jsonb);`
3. Tell them in a few lines: what works, what doesn't, where to look on the computer and the phone, and the one sentence to start with: "Check my Cortex and do the next jobs."
4. Offer the extras in `EXTRAS.md`, one at a time. Recommend two at most, starting with **Use Claude on your computer from your phone**.
