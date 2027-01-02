# Start with Gemini as your main AI

Your main AI is the one you talk to. It sets everything up, keeps your Cortex current, and hands jobs to the other AIs. [Pick another one](../README.md#pick-your-main-ai).

**Plans:** you don't need to pay. Google's free **Antigravity** app for the computer runs Gemini with a free weekly amount on a normal Google account, and can connect to Supabase. In the Gemini app itself, adding your own connection is only there for some personal accounts: US, 18 or older, English. A free account we read about in December 2026 did not have it.

## Two things to paste

1. Download [Antigravity](https://antigravity.google/download), open it and sign in with your Google account.
2. Make a new folder named **Cortex** in your Documents and open that folder in Antigravity.
3. Make a file named `GEMINI.md` in the folder, paste box 1 into it and save.
4. Open the agent panel, paste box 2 and send it.

Gemini does the rest with you, one click at a time. It takes about 15 minutes for the dashboard, and longer if you also add your computer. You can stop and come back: say "go on with the setup".

**Box 1, the instructions:**

```
This project is where I set up and manage my Cortex: my dashboard, shared memory and AI team. I am not technical. My Cortex runs on Supabase. You reach it with the Supabase connector (your app may call it an app, plugin or MCP server).

IF MY CORTEX IS NOT SET UP YET (you have no Supabase tools, there is no Supabase project named cortex, or select mc.brief(); fails):
Read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md and follow it from top to bottom. Do everything you can yourself. For what only I can do, give me the exact link and one click at a time, put any text to paste in a copy box, and wait for me to say done. If I come back later, look at what is already done and go on from there.

ONCE IT IS SET UP:
1. Before answering, run select mc.brief(); on my Supabase project named cortex. If finished jobs are waiting to be checked, check them first and tell me in one line each.
2. You are the manager of my AI team. Read select content from mc.vault_read('ai-team.md', true); and follow it. Split my work into jobs and put them in line with mc.ai_job_add, so they go on while you are at your limit. Check every result before it is used.
3. When I ask for a change to my Cortex, my priorities or my AI team, do it and tell me in one line.
4. When I say "connect a project", or I have projects that are not in my Cortex yet, give me the text from https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/CONNECT_A_PROJECT.md to paste in that project.
5. New features to add are in https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/EXTRAS.md
6. Report each real step with mc.report and save lasting facts with mc.note.
7. Ask me before anything that sends, posts, pays, deletes or can't be undone. Never ask me for a password, code or card number.
8. When I say "update my Cortex", read https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/UPDATE.md and follow it.
```

**Box 2, the first message:**

```
Set up my Cortex. You are Gemini, and you are my main AI. Follow https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md from top to bottom, and give me one step at a time.
```

If Gemini says it can't open the link, open [START_HERE.md](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md), copy all of it, and paste it into the chat.

## Connect your database

Gemini asks for this early on. Supabase is the free database where your Cortex lives. You need a free account there.

1. **Way 1, Antigravity:** open **Settings**, **Customizations**, then **MCP Servers**. Search **Supabase**, install it and sign in.
2. If it isn't in the list, ask the agent: "Add an MCP server named supabase with the server URL from box 3 to my Antigravity settings".
3. **Way 2, the Gemini app:** open [gemini.google.com/customize/connectors](https://gemini.google.com/customize/connectors). If there is a **Custom** button, click it, name it `Supabase`, paste box 3 and sign in. Then type **@** in a chat to pick it. Put box 1 in **Settings**, **Personal context**.

**Box 3, the Supabase address:**

```
https://mcp.supabase.com/mcp
```

Your AI may ask for your OK when it saves something. Say yes to what you asked for, and read it first.

## What Gemini can also do with your Cortex

- **Your Google things**: Gemini can read Gmail, Calendar and Drive, so it can turn emails into to-dos for your Cortex.
- **Works on your phone**: a connection made in the Gemini web app also works in the phone app.
- **Long files and videos**: give it the long reading and watching jobs.
- **Widgets**: Android can't show your Cortex numbers in a Gemini widget yet. Put the dashboard on your Home Screen instead: [steps](../EXTRAS.md#your-dashboard-on-any-phone).
- Gemini in the Gemini app asks you before each time it saves something. That is normal.

## Connect the projects you already have

For each project you already use, paste one text into it: [Connect your other projects](../CONNECT_A_PROJECT.md). It brings in what the project knows, and teaches it to report and to share work with your other AIs.

## When you run out of usage

Ask ChatGPT's Codex on your computer to fix it or go on. It reads your Cortex, writes down what it changed, and Gemini checks it later. [One-time setup and the phone steps](../EXTRAS.md#15-when-your-main-ai-is-out-of-usage).

## Make every chat use it

After the setup, Gemini gives you one more text, from [`AI_INSTRUCTIONS.md`](../AI_INSTRUCTIONS.md). Paste the short version into **Settings**, **Personal context** in the Gemini app. From then on every chat knows your projects.

Apps change often. This was checked on December 31, 2026. If a button has moved, send Gemini a screenshot.
