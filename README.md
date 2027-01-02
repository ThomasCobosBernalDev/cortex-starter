# Cortex

**One place that remembers what you are doing, shows what all your AIs are doing, and lets them share one memory. Free, and yours.**

[**Try the live demo**](https://thomascobosbernaldev.github.io/cortex-starter/) (made-up data, nothing to sign in to) · [**Set it up**](#pick-your-main-ai)

![Cortex overview in the Space look](docs/overview.jpg)

## What is it?

You talk to ChatGPT about one thing, Claude about another, Gemini about a third. None of them knows what the others know, and you keep explaining yourself.

Cortex is one dashboard and one memory behind all of them:

- **You see everything in one place.** What is running, what is finished, and what waits for you.
- **Your AIs remember.** Tell one AI something once, and the others can look it up.
- **Nothing you pay for goes to waste.** See how much of each AI you have used and when it resets.
- **Main AI out of usage?** Ask another one to fix it. Your main AI checks the change when it is back. [How](EXTRAS.md#15-when-your-main-ai-is-out-of-usage)
- **Your AIs work as a team.** Your main AI plans and hands out jobs. The others do them, even while your main one is at its limit. An AI with nothing to do gets new jobs by itself.
- **Ask all of them at once.** In the group chat, every AI answers the same question in its own live window, they talk it over, and you get one final answer. Good for "which one is better?", also with pictures.
- **Your computer is on it too.** How busy it is, which apps work the hardest, and whether it is on, from your phone.

You don't need to know how to code. You paste two texts, and your AI sets it up with you, one click at a time.

## Is it for me?

If you have more than one thing going on, yes. It doesn't have to be about tech or business.

| You are | Cortex can keep |
| --- | --- |
| **A student** | Classes, due dates, study plans, what you already covered |
| **A parent or running a home** | Appointments, bills to check, repairs, the school list, the next birthday |
| **Looking for a job** | Where you applied, who answered, what to send next |
| **Planning a trip, a wedding or a move** | Every step, who does it, what is still open |
| **A writer, musician or video maker** | Ideas, drafts, episodes, what is posted and what comes next |
| **Running a small business** | Customers to call back, orders, ads, invoices |
| **Learning something new** | Your plan, your notes, your progress |
| **Building an app or a game** | Steps, bugs, jobs for the other AIs, what was tested |

Use one project or fifty. You make a new one by saying it: "Start a project for our summer trip."

## How it works

```
   You talk to your AI, like always
                │
                ▼
  Your AI writes down what matters  ──►  Your Cortex  ◄──  Your computer says how it is doing
  (steps, facts, what waits on you)      (your own free
                                          database)
                                             │
                     ┌───────────────────────┼───────────────────────┐
                     ▼                       ▼                       ▼
              The dashboard           Your other AIs            Your phone
```

1. **Your AI does the writing.** When it starts, finishes or needs something, it adds one line to your Cortex. You don't fill in anything.
2. **It is saved in your own database.** That is a free account at Supabase, in your name. The maker of this kit can't see it.
3. **The dashboard shows it**, on your computer and your phone.
4. **Every AI you connect reads the same memory**, so you can switch between them without starting over.

## Already have it?

Say "**update my Cortex**" in your Cortex project, or paste the box from [UPDATE.md](UPDATE.md). Your data stays. The web page version is always the newest by itself.

## Pick your main AI

Your main AI is the one you talk to most. It sets everything up and becomes the manager of the others. You can change it later by asking.

| Your main AI | What you need | Dashboard | Start here |
| --- | --- | --- | --- |
| **Claude** | Any plan. Pro or higher for the dashboard inside Claude | Inside Claude, or as a web page | [**Start with Claude**](start/claude.md) |
| **ChatGPT** | Easiest on Plus or higher. On Free and Go, the desktop app | Web page | [**Start with ChatGPT**](start/chatgpt.md) |
| **Gemini** | A free Google account with Google's Antigravity app, or a Gemini account that allows custom apps | Web page | [**Start with Gemini**](start/gemini.md) |
| **Grok** | A Grok account where **New Connector** shows. We could not confirm that on free ones | Web page | [**Start with Grok**](start/grok.md) |

Each guide has the exact clicks and the **two things to paste**. The dashboard takes about 15 minutes. Adding your computer and the AI team takes longer, and you can do it another day.

**Use several AIs?** Pick one as the main one. The others join the team and read the same memory.

### Do the helpers need a paid plan?

**No. For Gemini and Grok, all you do is make a free account and sign in.** You need no paid plan. If a page asks for a card, skip it. They then take jobs in the terminal, without a browser tab. Only your main AI should be one you can use a lot.

| Helper | Free account works? | How much |
| --- | --- | --- |
| **DeepSeek** | Yes, no account needed | A daily amount |
| **Gemini** | Yes, make a free Google account and sign in | A weekly amount. Google doesn't publish the number |
| **Grok** | Yes, make a free Grok account and sign in | A small amount, number not published |
| **ChatGPT (Codex)** | Usually. People report that Free and Go accounts can sign in to the terminal version, but OpenAI's price page only promises the desktop app | A small amount on Free, more on Go. Numbers not published |
| **Claude** | No, Claude Code needs Pro or higher | Depends on the plan |

The setup asks about each one, signs you in, and tests it with a tiny job. If a free account is refused, that AI is turned off and nothing else changes. Nothing here starts a paid plan.

### Already have projects in Claude or ChatGPT?

Connect them too. You paste one text into each project. It brings what the project knows into your Cortex, and teaches it to report its steps and share its work with your other AIs: [**Connect your other projects**](CONNECT_A_PROJECT.md).

### What each AI brings

| | Claude | ChatGPT | Gemini | Grok |
| --- | --- | --- | --- | --- |
| Can be your main AI | Yes | Yes | Yes | Yes |
| Takes jobs in the background on a Mac | Yes | Yes | Yes | Yes |
| Takes jobs in the background on Windows | Yes | Yes | Answers in text only | Answers in text only |
| Usage is read by itself | Yes | Yes | Yes | Yes |
| Your Cortex on the phone | Claude app, web page, iPhone widget | Web page on the Home Screen | Web page on the Home Screen | Web page on the Home Screen |
| Strong at | Planning, long work, working inside your programs | Code, pictures, scheduled tasks | Gmail, Calendar, long files and videos | Live news and X |

Free **DeepSeek** can join the team too, without an account.

## What it costs

Cortex is free, and Supabase has a free plan that is enough for it. You only pay for the AI plans you already have. Nothing here needs an API key, a card or an upgrade. One thing to know: Supabase pauses free projects that nobody uses for about a week. Opening it at Supabase and clicking **Restore** brings it back with your data.

## Is it safe?

- Your data sits in your own database. The kit sends nothing to its maker.
- A browser or computer only gets in after you pair it with a code, and you can turn them off: a browser with `mc.page_off`, all computers at once with `mc.device_off`.
- Your AIs are told to ask you before they send, pay, post or delete anything.
- It is built to keep passwords, card numbers and keys out. Still, don't put them in.
- An AI that is connected to Supabase can reach what is in your Supabase account. If you keep other projects there, use a separate account for Cortex.

### Stop the AI companies from training on your chats

ChatGPT, Claude, Gemini and Grok can use your chats to improve their models unless you turn that off. It is free and takes about a minute for each: [**the exact clicks for every one**](PRIVACY.md).

## See it

Everything in the pictures is made-up sample data in the **Space** look. Pick a look with the palette button at the top.

### The Brain

Every dot is a note, every line is a real connection, and each color is a project.

![Galaxy Globe](docs/brain-globe.jpg)

Eight looks, one tap apart:

| | |
|---|---|
| ![Blue Brain](docs/brain-blue.jpg) **Blue Brain** | ![Black Hole](docs/brain-hole.jpg) **Black Hole** |
| ![DNA](docs/brain-dna.jpg) **DNA** | ![Purple Nebula](docs/brain-nebula.jpg) **Purple Nebula** |
| ![Topic Bloom](docs/brain-bloom.jpg) **Topic Bloom** | ![X-ray Brain](docs/brain-xray.jpg) **X-ray Brain** |
| ![The Table](docs/brain-table.jpg) **The Table** | |

### See how each project works, step by step

Open a project and its map shows every step, where it branches, what is running right now, and where it needs you.

![Online store map](docs/map-store.jpg)

| | |
|---|---|
| ![Cooking channel map](docs/map-video.jpg) | ![Podcast map](docs/map-podcast.jpg) |

### Make it yours

Press **Edit** on the Overview. Tap a card for other looks, drag it where you want it, resize it, or add another one.

![Edit the Overview](docs/edit.jpg)

### Every project and every AI in one place

| | |
|---|---|
| ![Projects](docs/projects.jpg) | ![AI usage](docs/usage.jpg) |

### Every job, and every link you want your AIs to see

**Jobs** is a board of what is in line, being worked on, being checked and done. A second AI checks every finished job. Tap a job for its story, its answer and where the files are. One that goes quiet turns orange. **Live** opens a window per AI, so you can watch them work. When a job stops early, your main AI looks at it by itself and sends it back, or gives it to another AI. **Saved** keeps links and videos. One of your AIs reads them within minutes, with the transcript, still pictures and comments where a site allows it, and sorts them by project.

| | |
|---|---|
| ![Jobs](docs/jobs.jpg) | ![Saved](docs/saved.jpg) |
| ![Live windows](docs/live.jpg) | ![Group chat](docs/chat.jpg) |

**Group chat:** one question, a live window for each AI you pick, a short talk between them, and one final answer. Switch **Talk it over** off for quick answers only. An AI close to its limit sits out.

### Make it yours

Colors, wallpapers of Rome, cities, castles and nature, and a Glass slider that shows more or less of the picture.

| | |
|---|---|
| ![Castle wallpaper](docs/wallpaper-castle.jpg) | ![Golden Rome wallpaper](docs/wallpaper-rome.jpg) |

## On your phone

Open the web page on any iPhone or Android, pair it once, and add it to your Home Screen: [steps](EXTRAS.md#your-dashboard-on-any-phone). Want it private, shown only by your own computer? [That way](EXTRAS.md#your-dashboard-on-your-phone-from-your-own-computer).

With Claude on an iPhone you also get a widget:

![The Cortex widget in three sizes, with sample numbers](docs/widget.jpg)

The [widget steps are here](EXTRAS.md#4-the-cortex-widget-on-your-iphone).

## Questions

**Do I need Claude?** No. Pick any of the four.

**Do I have to use it from a computer?** The setup is easiest on one. After that the phone is enough.

**Does it work on a Mac?** The dashboard and the memory work everywhere. So does the AI team in the background. Your AI gives you one line to paste, for a Mac or for Windows.

**What if I stop using an AI?** Your memory stays. Say "make ChatGPT my main AI" and go on there.

**My plan doesn't show a button from the guide.** Plans and menus change often. Send your AI a screenshot, or start with another AI you have.

**How new is this?** New. The database and the dashboard are tested. The Windows scripts run on a real laptop, but their newest parts were only tested with stand-in programs. On a Mac, real jobs for Claude, Gemini and DeepSeek and a real video worked, but the full setup line has not been run on a fresh Mac yet. Not every AI plan was tried. If something breaks, tell your AI what you see, or open an [issue](https://github.com/ThomasCobosBernalDev/cortex-starter/issues).

---

# For people who want the details

## Set it up by hand

Open the dashboard and tap **Set up** in the bar at the bottom. Pick your main AI, and it shows every click. In short:

1. **Make a free Supabase project** at [supabase.com/dashboard](https://supabase.com/dashboard) and name it `cortex`.
2. **Add the tables**: in Supabase, open **SQL Editor**, paste [`setup.sql`](setup.sql), click **Run**.
3. **Connect Supabase to your AI** (see your guide in [`start/`](start)).
4. **Connect the dashboard.** In Claude: open the [shared page](https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe), tap **Make your own**, then **Find my projects**. Anywhere else: open the web page with your own connect link and pair it.
5. **Tell your AIs to report** with the text in [`AI_INSTRUCTIONS.md`](AI_INSTRUCTIONS.md), say who the manager is: `select mc.main_set('chatgpt');`, and set your time zone and name: `select mc.settings('{"timezone":"America/Chicago","owner_name":"Dana"}');`
6. **Add the AI team and your computer.** Your AI gives you one line for PowerShell or the Mac Terminal. It runs [`windows/setup.ps1`](windows/setup.ps1) or [`mac/setup-mac.sh`](mac/setup-mac.sh), which ask before each install.
7. **Optional: AI plugins and phone capture**, two small Supabase functions: [`cortex-mcp`](supabase/functions/cortex-mcp/index.ts) and [`cortex-capture`](supabase/functions/cortex-capture/index.ts).

## The doors into your database

- Everything lives in a private `mc` schema with row level security on every table. Nothing in it is exposed through Supabase's public API.
- There are five small doors, each with its own secret: `public.cortex_ping` (computer stats), `public.cortex_jobs` (your computer fetches and finishes jobs, it can't add one), `public.cortex_page` (the web page), `public.cortex_mcp` (AI plugins) and `public.cortex_capture` (phone capture). For computers, pages and AI plugins only a hash of the secret is stored.
- The web page runs as a small database role of its own. It can use the dashboard's functions, but it can't pair anything, hand jobs to your computer, change the main AI, or reach anything outside Cortex. Its secret stays in that browser. `select * from mc.page_list();` lists the paired pages and `select mc.page_off(1);` turns one off.
- The vault scrubs ID-style numbers, card numbers, passwords, codes and API keys before saving.

## The functions your AIs use

| Call | What it does |
| --- | --- |
| `select mc.brief();` | Plain-text status of everything, to read before starting work |
| `select mc.report('{"project":"key","node":"step","state":"running","detail":"..."}'::jsonb);` | Report a step: `running`, `waiting`, `done`, `error` or `scheduled` |
| `select mc.note('key','id','Title','one or two lines');` | Save a lasting fact about a project |
| `select mc.board_put('{"project":"key","title":"...","sections":[...]}'::jsonb);` | Put a custom stats board on a project |
| `select mc.save_link('{"url":"https://...","project":"key"}');` | Keep a link. Your computer opens it, one of your AIs reads it and saves what matters |
| `select mc.take_over('key');` | The rules and the latest state, for an AI that steps in while your main one is out of usage |
| `select mc.fix_checked(3, 'good', 'what you found');` | Your main AI checked a change a stand-in made: `good`, `fixed` or `undone` |
| `select mc.autoplan_set('key', true, 'what is off limits');` | Let Cortex plan jobs for idle AIs on this project, or stop it with `false` |
| `select mc.job_person('key','G-12','what you have to do');` | A job only you can solve shows up under Needs you |
| `select mc.vault_put('{"path":"folder/name.md","content":"..."}'::jsonb);` | Save shared memory |
| `select * from mc.vault_search('words', true);` | Search shared memory |
| `select mc.earn('key', 120, 'source');` | Set what a source earned this month (the total so far; a new number replaces the old one) |
| `select mc.main_set('chatgpt');` | Choose your main AI: `claude`, `chatgpt`, `gemini` or `grok` |
| `select mc.page_pair('CODE', 'My phone');` | Let a browser open your dashboard |
| `select mc.usage_reading(42);` | Log your weekly Claude usage percent |

## The AI team

Your main AI is the manager and hands small jobs to the others, so a small plan lasts longer.

- `windows/ask-ai.ps1` starts one job for ChatGPT (Codex), Claude (Claude Code), Gemini (Antigravity CLI), Grok or DeepSeek (through OpenCode, free). Each job gets its own folder and copies of only the files you name. Files that look private are refused, and every job must say what is off limits.
- Codex runs in its own sandbox. DeepSeek gets file tools only: no commands, no web, nothing outside the job folder. Claude gets the same, without your connectors. On Windows, Gemini and Grok can read and answer but not change files. On a Mac they work in their own sandbox, kept to the job folder. Google's terms allow starting its own terminal program from another tool. On personal accounts Google may use what you type to improve its products unless you turn that off in the settings, so send Gemini nothing private.
- The usage of Claude, ChatGPT, Gemini and Grok is read every 15 minutes by the computer helper, without running any AI.
- A job that stops early is looked at 15 minutes later: the computer asks your main AI, which has no tools for this and can only answer. It sends the job back with clearer instructions, gives it to another AI, closes it, or tells you what only you can do. Two tries at most.
- An AI that has room and nothing to do for 10 minutes gets one to three new jobs, planned the same way from the project's notes and file names, on projects set to HIGH. At most 10 plans a day, and it pauses while 8 finished ones are unchecked. These jobs only read copies and never change your project.
- `links/cortex-links.py` opens a saved link on your computer, without any AI and without your accounts: page text, transcript, stills, description and comments where the site allows it. What it could not get is named.
- `select mc.ai_status();` says who has room and the pace: who to push so nothing is left at the reset, who to save, and when your main AI itself should hold back. `select mc.ai_set('{"ai":"grok","on":true,"plan":"trial"}');` adds an AI. `select mc.priority_set('my-game','high');` sets which project goes first.
- The rules every AI follows are saved in your vault as `ai-team.md` ([copy here](windows/ai-team.md)).

ChatGPT Free and Go: OpenAI's pricing page lists Codex in the desktop app only, while people report that signing in to the terminal version works too. The setup tests it and turns it off if your plan refuses. Terms and free limits change, so check them now and then.

## Files

- `start/`: one guide for each main AI, with the two things to paste.
- `START_HERE.md`: what your AI reads to set everything up.
- `CONNECT_A_PROJECT.md`: the text that brings in a project you already have.
- `PRIVACY.md`: how to stop AI companies from training on your chats.
- `EXTRAS.md`: phone, alerts, widgets, schedules and more, with prompts.
- `AI_INSTRUCTIONS.md`: the text that makes every chat use your Cortex.
- `index.html`: the dashboard, for Claude and as a web page.
- `wp/`: the wallpapers. Their licenses are in [`wp/CREDITS.md`](wp/CREDITS.md).
- `UPDATE.md` and `VERSION`: how a Cortex that is already set up gets the newest version.
- `setup.sql`: the database setup. Safe to run again; it never deletes data.
- `supabase/functions/`: the AI plugins and phone capture add-ons.
- `widget/`: the iPhone widget for the Claude app.
- `rules/stand-in.md`: what the other AIs on your computer read when you ask them to step in.
- `windows/`: the AI team kit, job line and computer helper for Windows.
- `mac/` and `helper/cortex-helper.sh`: the same for a Mac.
- `phone/`: the private phone app, shown by your own computer.
- `links/`: what opens saved links and videos.

## Start over

In the Supabase SQL Editor run `drop schema mc cascade; drop function if exists public.cortex_ping(text, jsonb), public.cortex_mcp(text, text, jsonb), public.cortex_capture(text, text, text), public.cortex_jobs(text, text, jsonb), public.cortex_page(text, text);` then run `setup.sql` again. To remove the Mac job runner and helper: `python3 ~/Cortex/cortex-jobs.py --uninstall` and `bash ~/Cortex/cortex-helper.sh --uninstall` (set up before January 2027: `launchctl unload ~/Library/LaunchAgents/com.cortex.helper.plist; rm ~/Library/LaunchAgents/com.cortex.helper.plist`). To remove the Windows job runner and helper, paste both lines into PowerShell: `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\Cortex\cortex-jobs.ps1" -Uninstall` and `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\Cortex\cortex-helper.ps1" -Uninstall`.

## License

MIT, except the wallpapers ([credits](wp/CREDITS.md)). Built with Claude. Not made or endorsed by Anthropic, OpenAI, Google, xAI, DeepSeek or Supabase.
