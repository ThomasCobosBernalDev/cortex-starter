# Update a Cortex that is already set up

Your copy is yours alone, so nobody can change it from outside. You say when it updates, or you let your own AI do it every week (step 6). Updating keeps all your data. Paste this into your **Cortex** project, in the AI that set it up:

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
select (select v from mc.config where k = 'kit_version') as kit_version,
  coalesce((select 'enable_seqscan=off' = any(p.proconfig) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'mc' and p.proname = 'vault_search' limit 1), false) as has_jan_1_fixes;
```
The newest version is in https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/VERSION . What changed is at the bottom of this page. The page and the computer can still be old when the database is current, so check all three parts.

### 2. The database
- **`has_jan_1_fixes` is false:** they need the whole `setup.sql` once. It keeps their data. If you changed functions in schema `mc` yourself, save those first with `mc.vault_put`, because this refreshes them. Then:
  1. They open https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/setup.sql , press **Ctrl + A**, then **Ctrl + C**.
  2. They open `https://supabase.com/dashboard/project/PROJECT_ID/sql/new` (fill in the real project ID), click in the big empty box, press **Ctrl + V**, and click **Run**.
- **Then, in every case:** run each file in `updates/` that is newer than their `kit_version`, oldest first (with no version, all of them). They are small, so run them yourself. They don't overwrite rules the owner changed. Now, in this order:
  1. https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/updates/2027-01-02.sql
  2. https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/updates/2027-01-02-2.sql (if they just ran the whole `setup.sql`, they already have this one)
  3. https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/updates/2027-01-02-3.sql (the same: the whole `setup.sql` has it). It is long. If you can't send it in one go, have them paste the whole `setup.sql` as above, which also keeps their data.
- Check: the query from step 1 shows the newest version and `true`, and `select mc.brief();` answers.

### 3. The dashboard
**They open it as the web page** (an address that ends in `github.io/cortex-starter/`): it is always the newest version. They only reload the page.

**They open it inside Claude:** a copy made with **Make your own** or **Duplicate** stays at the version it was copied from, and is often called "Cortex starter copy". Update that same copy, so its link and its phone bookmark stay:
1. Find it with your artifact tools: their own artifact named "Cortex", "Cortex starter copy" or similar. If there are several, ask which one they open. Never update one that belongs to someone else.
2. If you or they changed the page itself, say so first, because the new page replaces it. Changes to projects, names and data are in the database and stay.
3. Download https://github.com/ThomasCobosBernalDev/cortex-starter/archive/refs/heads/main.zip with a command and unpack it in your home folder, not in `/tmp` (files there can't be attached). Don't read `index.html` into the chat (it is over 1 MB).
4. Publish `index.html` and every picture in the folder `wp` (61 files, keep their paths, like `wp/rome.jpg` and `wp/t/rome.jpg`) to the **same** artifact in one go, with the title **Cortex**. Without the pictures the wallpapers stay dark, everything else works. Change nothing else. Its Supabase permission stays as it is.
5. Have them close and reopen it. If it shows **Demo data**: **Set up**, step 4, **Find my projects**, **cortex**.

If you have no tools to publish artifacts, or can't download the files: they open https://claude.ai/artifact/Ej1x8dGjrTx34Y5cWhbAwe , click **Make your own** (or **Duplicate**), allow Supabase, and use the new copy from then on. Help them rename it to **Cortex** from the menu next to its name, and keep the old one until the new one shows their data.

### 4. The computer
Needed when a change below says so, and for 2027-01-02-3 on every computer. Give them the line from START_HERE.md, step 4, for Windows or for a Mac, with their project's address and **publishable** key filled in. They paste it in PowerShell, or in Terminal on a Mac. Pasting it again is safe: it keeps the pairing when it can, and scripts that were changed are saved in `Cortex\my-changes`. Look there afterwards and put back only what the new version doesn't already fix.

### 5. The instructions in their projects
Give them this line to add to the instructions of their Cortex project, if it isn't there yet:
```
When I say "update my Cortex", read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and follow it.
```

### 6. Finish
Tell them in a few lines what is new, what you checked and what you didn't. Then offer automatic updates once, in plain words, and let them choose:
- **Install by itself:** a weekly scheduled task in their AI, if their plan has those, with the text below.
- **Only tell me:** the same task, but it stops after step 1 and says an update is there.
- **No:** they say "update my Cortex" when they want it.

```
Check my Cortex for updates. Compare kit_version in mc.config on my Supabase project named cortex with https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/VERSION . If they are the same, stop and say nothing. If there is a newer one, read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and do the parts you can do alone: the small files in updates/ and the dashboard with its pictures. Read each file first. Stop and ask me if it deletes data, sends data anywhere, needs a password, or would replace something I changed. Then tell me in two lines what is new and if there is anything I have to click.
```

Turn it on only after a clear yes, and tell them how to switch it off.

## What changed

### 2027-01-02-3
- **Gemini and Grok usage is read by itself**, like Claude and ChatGPT, every 15 minutes.
- **Your main AI looks at unfinished jobs by itself**, also when you have no chat open. It sends them back, gives them to another AI or closes them.
- **Idle AIs get jobs by themselves** for the projects you set to HIGH. Switch it off with `select mc.autoplan_all(false);`
- **Saved links are read right away:** page text, transcript, still pictures, description and comments, where the site allows it.
- **The Mac has it all too:** the AI team, the job line, usage and saved links.
- **Claude jobs can save files again.** A newer Claude Code refused it, and the job still looked finished.
- **Brain:** three buttons, Clean, Balanced and Full, choose how much it shows.
- **Jobs page:** pictures and files each AI made, and which jobs Cortex planned itself.
- (`updates/2027-01-02-3.sql`, the dashboard, and the line for the computer once more.)

### 2027-01-02-2
- **Jobs page:** every job the other AIs did, with its number, the AI, a plain name, the full answer and where the files are.
- **Jobs that stop early go on by themselves:** once more in the same chat, then to the backup AI. What is still unfinished goes to your main AI. You only see it when it needs a password, a payment or a decision.
- **Saved page:** keep a link or a video, and your main AI reads it the next time you chat about that project. It reads what it can open, and says so when it could not see a part, like the pictures in a video.
- **New look:** the menu is always open, new project icons, 12 colors, wallpapers in sections and a Glass slider.
- **The day on Overview:** a timeline of what ran and when.
- (`updates/2027-01-02-2.sql`, the dashboard with its `wp` folder. Nothing to do on the computer.)

### 2027-01-02
- **AI team takes the initiative:** new rules in `ai-team.md`, so your main AI keeps the other AIs busy without being asked, solves half-finished jobs itself, and calls jobs by a plain name. (`updates/2027-01-02.sql`)
- **Updates:** this page, "update my Cortex", and weekly automatic updates if you want them.

### 2027-01-01
- Bug fixes from three full checks: faster search, notes keep their title and shelf, safer job line, correct reset dates around New Year. (whole `setup.sql`, the dashboard, and the Windows line)
