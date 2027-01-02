# Stop AI companies from training on your chats

**What Cortex itself shows your AIs:** when it plans jobs for an idle AI, your main AI sees the project's notes, the names of its newest text files and the start of its plan files (like a README). The AI that gets the job sees copies of the files named in it. Files that look private are left out. Turn planning off with `select mc.autoplan_all(false);`, or keep a folder out by not adding it to `Cortex/projects.json`.

Most AI companies can use what you type to train or improve their models, and the switch is often on already. Turning it off is free and takes about a minute for each one. Everything keeps working.

Do it in every AI you use, and in every account you have there.

## ChatGPT (also covers Codex)
1. Open [chatgpt.com](https://chatgpt.com) and sign in.
2. Click your name at the bottom left, then **Settings**.
3. Click **Data controls**.
4. Turn off **Improve the model for everyone**, and click **Done**.

On a phone: open the side menu, tap your profile picture, then **Data controls**. On a personal plan this also covers Codex tasks. Codex in the cloud has one more switch of its own, **Include environments**, in the Codex settings. If you don't see it, you can skip it. [OpenAI's help page](https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt)

## Claude (also covers Claude Code)
1. Open [claude.ai/settings/data-privacy-controls](https://claude.ai/settings/data-privacy-controls) and sign in.
2. Turn off **Help improve our AI models** (it may say **Help improve Claude**).

On a phone: tap your name, then **Settings**, then **Privacy**. [Anthropic's help page](https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings)

## Gemini
The app and website have one switch. The terminal program for your AI team has another one.

**The app and website**
1. Open [myactivity.google.com/product/gemini](https://myactivity.google.com/product/gemini) and sign in.
2. Look for the setting about using your **chats** to train AI, and turn it off. Your history stays.
3. Don't see it? Click **On** near the top, then **Turn off**. This also stops saving your chat history, and some connected apps stop working in Gemini.

Google still keeps chats for about two months for safety, and people may read a small part of them. [Google's help page](https://support.google.com/gemini/answer/13594961)

**Antigravity, the terminal program**

Its first screen has a box already ticked that lets Google use what you type. Cortex runs it in the background, so you may never have seen that screen. The Windows setup now offers this step. To do it yourself:
1. On your computer, make a new empty folder and open it.
2. Click the address bar at the top of the folder window, type `powershell` and press **Enter**.
3. Type `agy` and press **Enter**. If it asks whether you trust the folder, say yes.
4. If you see **Terms of Service & Data Use**, untick the box, then choose **Done**.
5. Type `/config` and press **Enter**, then type `telemetry`.
6. Check that **Enable Telemetry** says **off**. If not, press the **right arrow** key.

It is saved with your Google account, so once is enough. Google may still keep some data, so give Gemini nothing private.

In the Antigravity app on your computer it is under **Settings**, **Account**. [Google's settings page](https://antigravity.google/docs/settings/)

## Grok
There are up to three switches: Grok itself, the terminal program, and X if you have an account there.

**Grok website**
1. Open [grok.com](https://grok.com) and sign in.
2. Open **Settings**, then **Data**.
3. Turn off **Improve the Model**.

In the phone app: **Settings**, then **Data Controls**. [Grok's help page](https://x.ai/legal/faq)

**Grok Build, the terminal program**
1. Press the **Windows** key, type `powershell` and press **Enter**.
2. Type `grok` and press **Enter**.
3. Type `/privacy` and press **Enter**.
4. Choose **Opt out**.

In July 2026 a researcher found that Grok Build sent whole project folders to the company, also with the switch off. That was [reported as stopped](https://www.bodegaone.ai/blog/grok-build-cli-uploaded-private-repos) about a day later. In Cortex, each Grok job starts in its own folder with copies of only the files you name. Don't start `grok` yourself inside a private folder. [Grok Build's list of commands](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/04-slash-commands.md)

**X (Twitter)**
1. Open [x.com/settings](https://x.com/settings) and sign in.
2. Click **Privacy & Safety**, then **Data sharing and personalization**.
3. Click **Grok & Third-party Collaborators**.
4. Uncheck the box that lets your posts and your chats with Grok be used for training.

[X's help page](https://help.x.com/using-x/about-grok)

## DeepSeek through OpenCode
Nothing to turn off. OpenCode says the company that runs the free DeepSeek model keeps nothing and doesn't train on your data. Other free models in OpenCode can have other rules, so check before you switch. [OpenCode's page](https://opencode.ai/docs/zen)

## Good to know
- **It works from now on.** What was already used for training can't be taken back.
- **Thumbs up and thumbs down can still share a chat.** Skip them in private chats.
- **It doesn't make chats secret.** The companies still keep them for a while and can check them for safety. Never type passwords, codes, card or ID numbers.
- **Work and school accounts** often have this off already, and the organization decides.
- **Say no to pop-ups** that ask to share your chats to improve the product. Check the switches again after a big update.
- **Your Cortex data** is in your own Supabase database. Only what an AI reads from it reaches that AI's company, and these switches cover that.

Checked on January 1, 2027. Companies move and rename these switches. If one is gone, search the settings for "improve", "train" or "data".
- **Jobs for other AIs** run in their own folder on your computer. ChatGPT, Gemini and Grok are told to stay inside it, but they may be able to read other files there. Cortex has no lock for your private folders on Windows: names that look private are never copied, but a program could still open them by itself. Don't run jobs on a computer with files no AI may see.
