# The iPhone widget: instructions for Claude

Someone wants the Cortex widget on their iPhone. It is ready made. **Use these two files as they are. Don't design a new widget, and don't restyle this one.**

- https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/widget/widget.js
- https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/widget/widget.json

It shows how much of its limit each AI on the team has used, when it resets, the 5-hour limits, how many things wait for the person and how many jobs are in line. It only reads. It shows the first 4 AIs that are on the team.

## Before you start
- They need their own Cortex first: the Supabase connector on, and a Supabase project named `cortex` with the tables from `setup.sql`. If that is missing, stop and point them to `START_HERE.md`.
- They need an iPhone or iPad with iOS 26.4 or later and the newest Claude app, signed in with the same account.

## Steps
1. Load your guide for iPhone widgets (iphone-widget-builder) if you have it, and follow its way to check and publish. Its steps for finding a look don't apply here, the look is done.
2. Get both files whole, with `curl` or your web fetch tool. If one comes back cut or summarized, get it another way. Never rebuild missing code from memory.
3. Find the id of their Supabase project named `cortex` with the connector. In `widget.js` put it in place of `PUT_YOUR_PROJECT_ID_HERE`. Change nothing else.
4. Run the query in `SQL` once with `execute_sql` on that project, only if the person's own message says that you may. It must answer with a list named `ais`. If a table is missing, their `setup.sql` is old: have them run the newest one again, it never deletes data. If the list is short, turn their AIs on with `mc.ai_set`. That result is also the sample for your check. Never publish it.
5. Check the widget. Fix only what your check calls an error. Leave hints about the look alone.
6. Publish it as a new private widget named **Cortex**. Never share it.
7. Tell them, one step at a time, how to add it. If the first picture says **Load**, they tap it, and tap again if it says **Tap again**.

## The colors
Green: behind an even pace, there is room to use more. Yellow: on pace. Red: going too fast, or used up. Lavender: the 5-hour limit. The white mark is where an even pace would be right now.
