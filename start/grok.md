# Start with Grok as your main AI

Your main AI is the one you talk to. It sets everything up, keeps your Cortex current, and hands jobs to the other AIs. [Pick another one](../README.md#pick-your-main-ai).

**Plans:** Grok's help pages say connectors are for all users. We could not confirm that a free account can add its own, and free limits are low. Try it: if **New Connector** shows, free is enough. If not, make another AI the main one and let Grok help from the terminal.

## Two things to paste

1. Open [grok.com](https://grok.com/), click **Projects**, and make a new one named **Cortex**.
2. Paste box 1 into the project's **instructions** and save.
3. Start a chat in the project, paste box 2 and send it.

Grok does the rest with you, one click at a time. It takes about 15 minutes for the dashboard, and longer if you also add your computer. You can stop and come back: say "go on with the setup".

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
Set up my Cortex. You are Grok, and you are my main AI. Follow https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md from top to bottom, and give me one step at a time.
```

If Grok says it can't open the link, open [START_HERE.md](https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/START_HERE.md), copy all of it, and paste it into the chat.

## Connect your database

Grok asks for this early on. Supabase is the free database where your Cortex lives. You need a free account there.

1. Open [grok.com/connectors](https://grok.com/connectors).
2. Click **New Connector**, then **Custom**.
3. Name it `Supabase`, paste the address from box 3, and save.
4. Sign in and click **Authorize**.

**Box 3, the Supabase address:**

```
https://mcp.supabase.com/mcp
```

Your AI may ask for your OK when it saves something. Say yes to what you asked for, and read it first.

## What Grok can also do with your Cortex

- **Live news and X**: Grok is the best one on the team for what is happening right now.
- **Tasks**: a daily check of what is new in your field, saved to your Cortex.
- **Grok Build** is Grok in the terminal. It takes jobs from your job line. xAI lists a free plan with a small amount, and the setup tests if your account is let in.
- **Widgets**: none with your own numbers. Put the dashboard on your Home Screen instead: [steps](../EXTRAS.md#your-dashboard-on-any-phone).

## Connect the projects you already have

For each project you already use, paste one text into it: [Connect your other projects](../CONNECT_A_PROJECT.md). It brings in what the project knows, and teaches it to report and to share work with your other AIs.

## When you run out of usage

Ask ChatGPT's Codex on your computer to fix it or go on. It reads your Cortex, writes down what it changed, and Grok checks it later. [One-time setup and the phone steps](../EXTRAS.md#15-when-your-main-ai-is-out-of-usage).

## Make every chat use it

After the setup, Grok gives you one more text, from [`AI_INSTRUCTIONS.md`](../AI_INSTRUCTIONS.md). Paste the short version into **Settings**, **Customize**. From then on every chat knows your projects.

Apps change often. This was checked on December 31, 2026. If a button has moved, send Grok a screenshot.
