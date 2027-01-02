-- Cortex update 2027-01-02. Small and safe to run twice. Adds the "Take the initiative" rules to ai-team.md and keeps everything you changed in it.
do $u$
declare v text; m text := mc.ai_short(mc.main_ai()); n text := $t$## Take the initiative
No AI with room left should sit idle while a project can still get better, and the owner should never have to say "use the other AIs".
1. At the start of every chat about a project, and again when you finish a step: run select mc.ai_status(); and keep about 3 ready jobs in line for each AI that has room. Don't ask first.
2. No job left? Make the next ones yourself: look for bugs, have one AI check another AI's work, research, speed, and improvements the owner would clearly like. Follow the newest thing the owner asked for. No filler, no repeats, nothing that is on hold.
3. When jobs finish, check them, use what is good, and hand out the next ones in the same turn.
4. A job that stopped halfway is yours to solve: send it back with clearer instructions, give it to another AI, or drop it. Bring the owner only passwords, payments and decisions only they can make.
5. Call a job by its number, the AI and a plain name, like: G-12, ChatGPT, "Fix the pit stop timer".

$t$;
begin
  select content into v from mc.vault where path = 'ai-team.md';
  if v is not null and position('## Take the initiative' in v) = 0 then
    n := replace(n, '{{M}}', m);
    v := case when position(E'\n## Start a new project' in v) > 0 then replace(v, E'\n## Start a new project', E'\n' || n || '## Start a new project') else v || E'\n\n' || n end;
    perform mc.vault_put(jsonb_build_object('path','ai-team.md','title','AI team','shelf','open','source','update','content', v));
  end if;
  insert into mc.config (k, v) values ('kit_version', '2027-01-02') on conflict (k) do update set v = excluded.v;
end $u$;
