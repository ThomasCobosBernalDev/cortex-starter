# Update a Cortex that is already set up

Your copy is yours alone, so nobody can change it from outside. Once a day the little program on your computer looks if a newer Cortex is out. That uses no AI. When there is one, your dashboard shows it with the text to copy, and your main AI mentions it. You say when it updates. Updating keeps all your data. Paste this into your **Cortex** project, in the AI that set it up:

```
Update my Cortex. Read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and follow it. Do everything you can yourself, and give me one click at a time for the rest.
```

Everything below is for your AI.

---

## Instructions for the AI

Say what you find in plain words. Never ask for a password or show a secret key. Updating must not delete data or undo something the owner changed. Before you run any SQL from this repo, read it, and stop if it deletes data or sends it somewhere.

### 1. See what is old
Run this on their Supabase project named `cortex`:
```sql
select (select v from mc.config where k = 'kit_version') as database_version,
  (select v from mc.config where k = 'jobs_kit') as job_runner_version,
  (select string_agg(coalesce(m.name, m.id) || ': ' || coalesce(m.extra->>'kit', 'older than January 2, 2027'), ', ') from mc.machines m) as computer_versions;
```
The newest version is in https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/VERSION . An empty answer means old. The database, the page and the computer update separately, so check all three. What changed is at the bottom of this page.

### 2. The database: one paste
They paste the whole `setup.sql` once. It is the same for every older version, skips nothing and keeps their data. Their own sentences in `ai-team.md` stay, only sentences that the kit itself changed are replaced. Don't send the file through the chat yourself, it is too long. If someone changed functions in schema `mc`, save those first with `mc.vault_put`, because this refreshes them.
1. They open https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/setup.sql , press **Ctrl + A**, then **Ctrl + C**.
2. They open `https://supabase.com/dashboard/project/PROJECT_ID/sql/new` (fill in the real project ID), click in the big empty box, press **Ctrl + V**, and click **Run**. If Supabase warns about the query, they confirm: it refreshes functions and deletes none of their data.
3. Check: the query from step 1 shows the newest `database_version`, and `select mc.brief();` answers. If Supabase showed an error, read it, fix the cause and have them run it again. Running it twice is safe.

### 3. The dashboard
**They open it as the web page** (an address that ends in `github.io/cortex-starter/`): it is always the newest version. They only reload the page.

**Their own computer shows it on their phone** (a folder `CortexPhone`): save the newest `index.html` as `CortexPhone/cortex.html`, and copy the newest `phone/server.py`, `phone/pair.html` and the folder `wp` over the old ones. Never touch `CortexPhone/private`. Then restart it (EXTRAS.md has the command).

**They open it inside Claude:** a copy made with **Make your own** or **Duplicate** stays at the version it was copied from, and is often called "Cortex starter copy". Update that same copy, so its link and its phone bookmark stay:
1. Find it with your artifact tools: their own artifact named "Cortex", "Cortex starter copy" or similar. If there are several, ask which one they open. Never update one that belongs to someone else.
2. If you or they changed the page itself, say so first, because the new page replaces it. Changes to projects, names and data are in the database and stay.
3. Download https://github.com/ThomasCobosBernalDev/cortex-starter/archive/refs/heads/main.zip with a command and unpack it in your home folder, not in `/tmp` (files there can't be attached). Don't read `index.html` into the chat (it is over 1 MB).
4. Publish `index.html` and every picture in the folder `wp` (61 files, keep their paths, like `wp/rome.jpg` and `wp/t/rome.jpg`) to the **same** artifact in one go, with the title **Cortex**. Without the pictures the wallpapers stay dark, everything else works. Change nothing else. Its Supabase permission stays as it is.
5. Have them close and reopen it. If it shows **Demo data**: **Set up**, step 4, **Find my projects**, **cortex**.

If you have no tools to publish artifacts, or can't download the files: they open https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe , click **Make your own** (or **Duplicate**), allow Supabase, and use the new copy from then on. Help them rename it to **Cortex** from the menu next to its name, and keep the old one until the new one shows their data.

### 4. The computer
Needed on every computer whose version from step 1 is older than the newest one (`select mc.brief();` says so too). Give them the line from START_HERE.md, step 4, for Windows or for a Mac, with their project's address and **publishable** key filled in. They paste it in PowerShell, or in Terminal on a Mac. Pasting it again is safe: it keeps the pairing when it can, and scripts that were changed are saved in `Cortex\my-changes`. Look there afterwards and put back only what the new version doesn't already fix.

### 5. The instructions in their projects
Give them this line to add to the instructions of their Cortex project, if it isn't there yet:
```
When I say "update my Cortex", read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and follow it.
```

### 6. Finish
Tell them in a few lines what is new, what you checked and what you didn't.

**Looking for updates is automatic and needs no AI.** Once a day the program on their computer downloads one line from GitHub, the newest version number. Nothing about them is sent and nothing installs by itself. If a newer one is out, `mc.brief()` tells you and the dashboard shows **A new Cortex is ready**. Without a computer, `mc.brief()` asks you to look once every 8 days.

If they still have a weekly task in their AI that looks for updates, they can turn it off, because it uses up their limit for nothing. Offer to do that.

## Do my projects have to be told?
No. Your projects read the rules and the latest state from your Cortex at the start of each task, so a change in the database reaches all of them by itself. A chat that is open right now sees it the next time it looks. The texts you pasted into your projects and settings stay as they are, unless a version below says to paste something again. None of them says that so far.

## What changed

### 2027-01-02-13
- **A new look for the Overview.** Bolder letters, a moving character for each AI (one switch turns them off), the jobs that run now in one list, and a red number on each project that waits on you. Tap a job in **Working now** and it opens in place. It fits any number of computers and AIs.
- **Edit.** Press **Edit** at the top of the Overview. Tap a card for other looks, drag it to move it, drag its corner to resize it, remove it or add another one. There are over 20 looks, all with your own numbers. The phone keeps its own list. **Start over** brings the standard one back.
- **The Jobs page follows your glass setting,** from solid to liquid.
- Like the old look better? Palette button, **New look**, off.
- (the dashboard is enough. In the web version, also paste the whole `setup.sql` once, so the Overview knows which AI is your main one. Nothing for the computer.)

### 2027-01-02-12
- **Watch the AIs think in the group chat.** Every AI you ask opens its own window, and you see live what it looks up and writes. When all answers are in, they talk it over by themselves: what is wrong, what is missing, whose answer is better. Then your main AI writes **one final answer**, right below the whole discussion. For a quick answer, switch **Talk it over** off. Talking it over uses about 2 to 3 times as much as a quick answer, so that switch and fewer AIs save the most.
- **Follow-up questions remember more.** In the same chat, the AIs get your last 5 questions with their answers, in short. **New chat** starts fresh.
- **Jobs and Activity are one page,** and the phone pages are shorter, with Saved and Artifacts in the bottom bar.
- It needs the computer line once more. Until then the group chat still answers, only without the live lines.
- (the whole `setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-11
- **Group chat.** Ask one question, and every AI you pick answers once, in a few sentences. Drop in up to three pictures, for example two thumbnails. Tap **Let them discuss** and each one reacts to the others. Each AI gets only your question and the one before it, and one that is close to its limit sits out, so it uses very little. Nothing runs until you ask. It needs the computer line once more, and the computer on and awake.
- **The nightly copy into your Cortex** is a ready prompt now: once a night your AI copies new notes, documents, skills and pages into the Brain, so every other AI can find them. [EXTRAS.md, number 7](EXTRAS.md#7-copy-your-notes-into-the-brain-every-night). Offer it to people who don't have it yet.
- **Less usage for work on a schedule.** New rule for the AI team: scans, nightly copies and daily checks run on a smaller model, and one usage check is enough. Look at the scheduled tasks the owner already has, and offer to switch them.
- (the whole `setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-10
- **Cortex as a full-page phone app that stays private.** Your own computer can show your dashboard on your phone through Tailscale, so the page isn't on the public internet and your phone holds no database key. Steps: [EXTRAS.md](EXTRAS.md#your-dashboard-on-your-phone-from-your-own-computer). Optional.
- **The file list opens fast again,** also with thousands of notes.
- **AI jobs on a Mac can't read two more private places:** the folder where many programs keep their keys (`.config`) and the phone app's key. You get this the next time you paste the computer line; no need to do it just for this.
- (the whole `setup.sql` and the dashboard.)

### 2027-01-02-9
- **Cortex looks for updates every day, without AI.** The program on your computer reads one line from GitHub once a day. When there is something new, the dashboard shows it with the text to copy. It never installs by itself. The weekly update task in your AI isn't needed any more. It needs the computer line once more.
- **"When your main AI runs out" is on the AI plugins page:** the steps to ask ChatGPT on the computer or your phone, where you can find them without your main AI.
- **Fixed on a Mac:** the last version kept saying the programs on the computer were old, also right after the computer line was pasted.
- (the whole `setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-8
- **Watch your AIs work:** Jobs has a Live tab with one window per AI, showing what it writes and does. It only runs while you look at it and uses no AI. Gemini only speaks at the end, so its window fills when it is done. It needs the computer line once more.
- **Fairer second checks.** A checking AI that could not open the files or see the pictures sometimes called them missing. Now it says it could not see them, and the job is not sent back.

### 2027-01-02-7
- **A second AI checks every finished job.** A different AI reads the work and tries to prove it wrong. If it finds a real problem, your main AI sends the job back by itself. It needs two AIs on the team and uses a little of their limits (30 small checks a day at most). Switch it off with `select mc.checks_on(false);`
- **Jobs has a board:** In line, Working, Checking, Needs you, Done. Tap a job for its story: who did what, how long it took, and when it was sent back.
- **A job that goes quiet turns orange** after 5 minutes without a sign, with the last thing the AI said. An AI that only answers at the end (Gemini, and Claude in the job line) is never marked.
- **New Brain look, the Table:** each project is a patch of dots on a round table, and a line of light shows where the work is.
- **Your year of AI work** on the Usage page, one square per day, for every AI.
- (the whole `setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-6
- **A safer web page.** A phone or browser paired with your Cortex can now use only what the dashboard's own screens and buttons need. It can no longer rewrite or delete your notes, switch AIs off or log earnings.
- A paired device can still read your Cortex and make an address for another AI, so if you lose one, ask your AI to run `select mc.page_list();`, take it away with `select mc.page_off(NUMBER);` and check your AI addresses.
- (only the whole `setup.sql`, once. Nothing to paste on the computer.)

### 2027-01-02-5
- **Another AI can step in when your main AI is out of usage.** You ask it in normal words. It reads where things stand, keeps a copy of each file it changes, and writes down what it did.
- **Everyone is on the same page afterwards.** Your main AI sees those changes first when it is back, checks them, and tells you if the fix made sense or left a bug.
- **From the phone too**, with Codex in the ChatGPT app: [steps](EXTRAS.md#15-when-your-main-ai-is-out-of-usage).
- **Brain on the phone** uses the full width, with one row of buttons and a project list.
- (the whole `setup.sql`, the dashboard, and the line for the computer: say **Y** to the new question about stepping in.)

### 2027-01-02-4
A check of how everything works together, from a new setup to weeks of use.
- **Jobs don't get stuck anymore.** When an AI is at its weekly limit, signed out or switched off, its job goes to the backup, or Cortex says why it can't start.
- **Half-finished work is noticed**, also when the AI made files.
- **Saved links don't get lost** when a job is cancelled or an AI is off.
- **To-dos from your phone or email reach your AI**, and show on Overview with a Done button. Notes from other AIs are listed until they are checked.
- **Cortex says what is wrong with the setup:** which AI is signed out, when the programs on the computer are old, and why an idle AI gets no jobs.
- **Warnings for every AI's limit**, not only Claude's. Old numbers no longer count as "a lot left".
- **Long work no longer disappears** from the list after 30 minutes.
- **Automatic jobs** take turns between your HIGH projects, and stop for an AI that keeps failing.
- **Computer:** stray API keys can't be used by accident, ChatGPT work outside the job line is counted, jobs are no longer counted twice, several project folders, and the Mac setup line works (it stopped with "The line was not complete").
- **Updating is one paste** now, for every older version.
- (the whole `setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-3
- **Gemini and Grok usage is read by itself**, like Claude and ChatGPT, every 15 minutes.
- **Your main AI looks at unfinished jobs by itself**, also when you have no chat open. It sends them back, gives them to another AI or closes them.
- **Idle AIs get jobs by themselves** for the projects you set to HIGH. Switch it off with `select mc.autoplan_all(false);`
- **Saved links are read right away:** page text, transcript, still pictures, description and comments, where the site allows it.
- **The Mac has it all too:** the AI team, the job line, usage and saved links.
- **Claude jobs can save files again.** A newer Claude Code refused it, and the job still looked finished.
- **Brain:** three buttons, Clean, Balanced and Full, choose how much it shows.
- **Jobs page:** pictures and files each AI made, and which jobs Cortex planned itself.
- (`setup.sql`, the dashboard, and the line for the computer.)

### 2027-01-02-2
- **Jobs page:** every job the other AIs did, with its number, the AI, a plain name, the full answer and where the files are.
- **Jobs that stop early go on by themselves:** once more in the same chat, then to the backup AI. What is still unfinished goes to your main AI. You only see it when it needs a password, a payment or a decision.
- **Saved page:** keep a link or a video, and your main AI reads it the next time you chat about that project. It reads what it can open, and says so when it could not see a part, like the pictures in a video.
- **New look:** the menu is always open, new project icons, 12 colors, wallpapers in sections and a Glass slider.
- **The day on Overview:** a timeline of what ran and when.
- (`setup.sql`, and the dashboard with its `wp` folder.)

### 2027-01-02
- **AI team takes the initiative:** new rules in `ai-team.md`, so your main AI keeps the other AIs busy without being asked, solves half-finished jobs itself, and calls jobs by a plain name.
- **Updates:** this page, "update my Cortex", and weekly automatic updates if you want them.

### 2027-01-01
- Bug fixes from three full checks: faster search, notes keep their title and shelf, safer job line, correct reset dates around New Year. (whole `setup.sql`, the dashboard, and the Windows line)
