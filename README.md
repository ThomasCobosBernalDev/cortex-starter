# Cortex starter

One dashboard for everything your AI assistants are doing: what is running, what is done, what is waiting on you, how your computers are holding up, and a shared memory any AI can search. It runs as a Claude artifact and reads your own free Supabase database, so your data never leaves your account.

![Cortex overview in the Space look](docs/overview.jpg)

## What you get

The same dashboard its author runs every day, with demo data until you connect your own:

- **Overview**: what needs you, what is waiting on others, what runs next, your computers and AI usage.
- **Brain**: your notes and projects as a galaxy that links itself up. Seven looks, a camera tour, and an Ask button.
- **Projects**: each project with its steps, flowchart, notes, live board and history.
- **AI team**: how much of Claude, ChatGPT, Gemini, Grok and free DeepSeek is used, who is busy, and which project goes first.
- **Job line**: jobs for the other AIs wait in your Cortex and your computer starts them, also while Claude is at its limit. A job stopped by a 5-hour limit goes on after the reset.
- **AI plugins**: hook ChatGPT, Gemini and local models up to the same memory.
- **Artifacts**, **Automations**, **Computers**, **Usage**, **Activity**, and **Add a chat** (one paste connects any chat).

Everything in the pictures is made-up sample data in the **Space** look. Pick a look with the palette button at the top.

### The Brain

Every dot is a note, every line is a real connection, and each color is a project.

![Galaxy Globe](docs/brain-globe.jpg)

Seven looks, one tap apart:

| | |
|---|---|
| ![Blue Brain](docs/brain-blue.jpg) **Blue Brain** | ![Black Hole](docs/brain-hole.jpg) **Black Hole** |
| ![DNA](docs/brain-dna.jpg) **DNA** | ![Purple Nebula](docs/brain-nebula.jpg) **Purple Nebula** |
| ![Topic Bloom](docs/brain-bloom.jpg) **Topic Bloom** | ![X-ray Brain](docs/brain-xray.jpg) **X-ray Brain** |

### See how each project works, step by step

Open a project and its map shows every step, where it branches, what is running right now, and where it needs you.

![Online store map](docs/map-store.jpg)

| | |
|---|---|
| ![Cooking channel map](docs/map-video.jpg) | ![Podcast map](docs/map-podcast.jpg) |

### Every project and every AI in one place

| | |
|---|---|
| ![Projects](docs/projects.jpg) | ![AI usage](docs/usage.jpg) |

## Set it up: two things to paste

1. Open [claude.ai/projects](https://claude.ai/projects), click **New project**, and name it **Cortex**.
2. Paste this into the project's **instructions** and save:

```
This project is where I set up and manage my Cortex: my dashboard, shared memory and AI team. I am not technical.

IF MY CORTEX IS NOT SET UP YET (you have no Supabase connector, there is no Supabase project named cortex, or select mc.brief(); fails):
Read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md and follow it from top to bottom. Do everything you can yourself. For what only I can do, give me the exact link and one click at a time, put any text to paste in a copy box, and wait for me to say done. If I come back later, look at what is already done and go on from there.

ONCE IT IS SET UP:
1. Before answering, run select mc.brief(); with the Supabase connector. If finished jobs are waiting to be checked, check them first and tell me in one line each.
2. You are the manager of my AI team. Read select content from mc.vault_read('ai-team.md', true); and follow it. Split my work into jobs and put them in line with mc.ai_job_add, so they go on while you are at your limit. Check every result before it is used.
3. When I ask for a change to my Cortex, my priorities or my AI team, do it and tell me in one line.
4. New features to add are in https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/EXTRAS.md
5. Report each real step with mc.report and save lasting facts with mc.note.
6. Ask me before anything that sends, posts, pays, deletes or can't be undone. Never ask me for a password, code or card number.
```

3. Start a chat in that project and paste this:

```
Set up my Cortex. Follow https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md from top to bottom, and give me one step at a time.
```

Claude does the rest with you, one click at a time, and gives you one line to paste on your Windows computer for the AI team. Phone alerts, widgets, daily checks and more are in [`EXTRAS.md`](EXTRAS.md).

## On your iPhone

![The Cortex widget in three sizes, with sample numbers](docs/widget.jpg)

The same numbers as a widget on your Home Screen or Lock Screen. The files are ready, and the [steps are here](EXTRAS.md#4-the-cortex-widget-on-your-iphone).

## Or set it up by hand (about 15 minutes, no coding)

Tap **Set up** in the bar at the bottom of the dashboard. It walks you through every click. In short:

1. **Get your own copy of the page.** On the shared [Cortex starter page](https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe), tap **Make your own** (or **Duplicate**). Your copy uses your own connectors.
2. **Make a free Supabase project** at [supabase.com/dashboard](https://supabase.com/dashboard) and name it `cortex`.
3. **Connect Supabase to Claude** at [claude.ai/settings/connectors](https://claude.ai/settings/connectors).
4. **Add the tables**: in Supabase, open **SQL Editor**, paste [`setup.sql`](setup.sql), click **Run**.
5. **Point the dashboard at it**: tap **Find my projects** and pick `cortex`.
6. **Tell your AIs to report**: copy the prompt from the setup guide into your Claude project instructions (also in [`AI_INSTRUCTIONS.md`](AI_INSTRUCTIONS.md)).
7. **Windows: add the AI team, the job line and your computer**: copy the prompt from step 7 into a Claude chat that has Supabase. Claude gives you one line to paste into PowerShell. It runs [`windows/setup.ps1`](windows/setup.ps1), which asks before each install.
8. **Optional, AI plugins and phone capture**: paste the prompt from step 8 into a Claude chat with the Supabase connector. Claude deploys [`cortex-mcp`](supabase/functions/cortex-mcp/index.ts) and [`cortex-capture`](supabase/functions/cortex-capture/index.ts) for you. Then each AI gets its own address on the **AI plugins** tab.

## How it works

```
 Your AIs (Claude chats, Claude Code, scripts)
        │  select mc.report(...)  /  mc.note(...)  /  mc.vault_put(...)
        ▼
 Your Supabase project  ──  schema "mc" (private, row-level security on)
        ▲                          ▲
        │ Supabase connector       │ public.cortex_ping (token-checked)
 Cortex dashboard (artifact)   Computer helper (every 2 min)
```

- Everything lives in a private `mc` schema with row level security turned on for every table. The setup script does this for you, and nothing in it is exposed through Supabase's public API.
- The only outside doors are `public.cortex_ping` (computer stats, needs a device token), `public.cortex_jobs` (lets your computer fetch and finish jobs, never add one, needs the same token), `public.cortex_mcp` (AI plugins, needs a per-AI key) and `public.cortex_capture` (phone capture, needs your capture key). Only hashes of device and AI keys are stored, and each key can be turned off from the dashboard.
- Your copy of the page talks to your database through your own Supabase connector. Nothing is sent to the author.
- The vault scrubs ID-style numbers, card numbers, passwords, codes and API keys before saving.

## The functions your AIs use

| Call | What it does |
| --- | --- |
| `select mc.brief();` | Plain-text status of everything, to read before starting work |
| `select mc.report('{"project":"key","node":"step","state":"running","detail":"..."}'::jsonb);` | Report a step: `running`, `waiting`, `done`, `error` or `scheduled` |
| `select mc.note('key','id','Title','one or two lines');` | Save a lasting fact about a project |
| `select mc.board_put('{"project":"key","title":"...","sections":[...]}'::jsonb);` | Put a custom stats board on a project |
| `select mc.vault_put('{"path":"folder/name.md","content":"..."}'::jsonb);` | Save shared memory |
| `select * from mc.vault_search('words', true);` | Search shared memory |
| `select mc.earn('key', 120, 'source');` | Log earnings for this month |
| `select mc.usage_reading(42);` | Log your weekly AI usage percent |

## The AI team

Claude is the manager and hands small jobs to the other AIs, so a small Claude plan lasts longer.

- `windows/ask-ai.ps1` starts one job for ChatGPT (Codex), DeepSeek (through OpenCode, free) or Grok. Each job gets its own folder and copies of only the files you name. Files that look private are refused, and every job must say what is off limits.
- Codex runs in its own sandbox. DeepSeek gets file tools only: no commands, no web, nothing outside the job folder. Grok can read and answer but not change files.
- Claude's and ChatGPT's usage is read every 15 minutes by the Windows helper, without running any AI. Other AIs are counted per job or typed in.
- `select mc.ai_status();` says who has room and the pace: who to push so nothing is left at the reset, who to save, and when Claude itself should hold back. `select mc.ai_set('{"ai":"grok","on":true,"plan":"trial"}');` adds an AI. `select mc.priority_set('my-game','high');` sets which project goes first.
- The rules every AI follows are saved in your vault as `ai-team.md` ([copy here](windows/ai-team.md)).

ChatGPT Go: OpenAI's pricing page lists Codex for Go in the desktop app only, while some Go users report the terminal version works. The setup tests it and turns it off if your plan refuses. Terms and free limits change, so check them now and then.

## Files

- `START_HERE.md`: what Claude reads to set everything up.
- `EXTRAS.md`: phone access, alerts, widgets, schedules and more, with prompts.
- `index.html`: the dashboard (setup.sql and the plugin code are built into it, so the setup guide can show them).
- `setup.sql`: the database setup. Safe to run again; it never deletes data.
- `supabase/functions/cortex-mcp/index.ts`: the AI plugins add-on (one MCP address per AI, read only or read plus its own inbox).
- `supabase/functions/cortex-capture/index.ts`: the phone capture add-on (a private key in the address; notes land in your task list).
- `widget/`: the iPhone widget. `EXTRAS.md`, number 4, has the steps to put it on your phone.
- `windows/`: the AI team kit and computer helper for Windows.
- `helper/cortex-helper.sh`: the same helper for a Mac.
- `AI_INSTRUCTIONS.md`: the prompt to give your AIs.

## Start over

In the Supabase SQL Editor run `drop schema mc cascade; drop function if exists public.cortex_ping(text, jsonb), public.cortex_mcp(text, text, jsonb), public.cortex_capture(text, text, text);` then run `setup.sql` again. To remove the Mac helper: `launchctl unload ~/Library/LaunchAgents/com.cortex.helper.plist && rm -rf ~/cortex ~/Library/LaunchAgents/com.cortex.helper.plist`. To remove the Windows helper: `powershell -ExecutionPolicy Bypass -File cortex-helper.ps1 -Uninstall`.

## License

MIT. Built with Claude. Not made or endorsed by Anthropic.
