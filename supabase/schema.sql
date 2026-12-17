-- Game On! – Datenbank-Schema (Supabase / Postgres)
-- Idempotent: kann mehrfach ausgeführt werden.

-- ---------- Turnierdaten (nur vom Sync-Job beschrieben) ----------
create table if not exists public.players (
  id          text primary key,           -- slug, z. B. "luke-littler"
  name        text not null,
  country     text,                       -- Wikipedia-Code, z. B. ENG, NED
  seed        int,
  qualifier   boolean not null default false,
  wiki_title  text,
  photo_url   text,
  photo_page  text,                       -- Link zur Bildquelle (Lizenz)
  updated_at  timestamptz not null default now()
);

-- Termin geschätzt: Paarung steht noch nicht im Wikipedia-Spielplan, start_time ist der
-- frühestmögliche Session-Termin der Runde (Tippschluss spätestens dann).
alter table public.matches add column if not exists start_estimated boolean not null default false;

-- Fotos liegen selbst gehostet im Storage (keine Verbindung der Besucher zu Wikimedia)
alter table public.players add column if not exists photo_src text;          -- Original-URL bei Wikimedia
alter table public.players add column if not exists photo_author text;
alter table public.players add column if not exists photo_license text;
alter table public.players add column if not exists photo_license_url text;
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;

create table if not exists public.matches (
  id          text primary key,           -- "R1-01" … "R7-01"
  round       int  not null check (round between 1 and 7),
  slot        int  not null,
  best_of     int  not null,
  p1          text references public.players(id),
  p2          text references public.players(id),
  s1          int,
  s2          int,
  avg1        numeric(5,2),
  avg2        numeric(5,2),
  sets        jsonb,                      -- [["3","1"],["2","3"],…] Legs je Satz
  start_time  timestamptz,                -- Sessionbeginn = Tippschluss
  match_no    int,                        -- Spielnummer laut Spielplan
  winner      text references public.players(id),
  updated_at  timestamptz not null default now(),
  unique (round, slot)
);

create table if not exists public.app_settings (
  key   text primary key,
  value jsonb not null
);
insert into public.app_settings(key, value)
values ('bracket_lock', '"2026-12-11T19:00:00Z"')
on conflict (key) do nothing;

-- ---------- Nutzerdaten ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 2 and 24),
  created_at    timestamptz not null default now()
);
-- Versteckte Mitspieler (z. B. Claude als KI-Mitspieler): sammeln Punkte, erscheinen aber für
-- niemanden außer sich selbst in Ranglisten, Tipp-Listen oder Profilen. Nur per SQL setzbar.
alter table public.profiles add column if not exists hidden boolean not null default false;

create table if not exists public.tips (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  match_id    text not null references public.matches(id) on delete cascade,
  winner      text not null references public.players(id),
  s1          int,
  s2          int,
  updated_at  timestamptz not null default now(),
  primary key (user_id, match_id)
);

create table if not exists public.brackets (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  picks       jsonb not null default '{}'::jsonb,   -- {"R1-01":"luke-littler", …}
  updated_at  timestamptz not null default now()
);

create table if not exists public.groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 40),
  invite_code  text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  owner        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id  uuid not null references public.groups(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- ---------- Hilfsfunktionen ----------
create or replace function public.match_locked(m public.matches)
returns boolean language sql stable as $$
  select m.winner is not null
      or (m.start_time is not null and m.start_time <= now())
$$;

create or replace function public.is_match_locked(mid text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select public.match_locked(m) from public.matches m where m.id = mid), true)
$$;

create or replace function public.is_hidden(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select hidden from public.profiles where id = uid), false)
$$;

create or replace function public.bracket_locked()
returns boolean language sql stable security definer set search_path = public as $$
  select now() >= (select (value #>> '{}')::timestamptz from public.app_settings where key = 'bracket_lock')
$$;

-- Prüft, ob ein Tipp zum Spiel passt (Spieler, Satzergebnis, nicht gesperrt).
create or replace function public.tip_valid(mid text, w text, a int, b int)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare m public.matches; need int;
begin
  select * into m from public.matches where id = mid;
  if not found or public.match_locked(m) or m.p1 is null or m.p2 is null then return false; end if;
  if w not in (m.p1, m.p2) then return false; end if;
  if a is null and b is null then return true; end if;
  if a is null or b is null then return false; end if;
  need := (m.best_of + 1) / 2;
  if w = m.p1 then return a = need and b between 0 and need - 1; end if;
  return b = need and a between 0 and need - 1;
end $$;

drop function if exists public.round_mult(int);
drop function if exists public.bracket_points(int);

-- Profil automatisch beim Registrieren anlegen.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists tips_touch on public.tips;
create trigger tips_touch before update on public.tips for each row execute function public.touch_updated_at();
drop trigger if exists brackets_touch on public.brackets;
create trigger brackets_touch before update on public.brackets for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ----------
alter table public.players       enable row level security;
alter table public.matches       enable row level security;
alter table public.app_settings  enable row level security;
alter table public.profiles      enable row level security;
alter table public.tips          enable row level security;
alter table public.brackets      enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;

drop policy if exists "players read" on public.players;
create policy "players read" on public.players for select using (true);
drop policy if exists "matches read" on public.matches;
create policy "matches read" on public.matches for select using (true);
drop policy if exists "settings read" on public.app_settings;
create policy "settings read" on public.app_settings for select using (true);

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (not hidden or id = auth.uid());
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Eigene Tipps immer sichtbar, fremde erst nach Tippschluss.
drop policy if exists "tips read" on public.tips;
create policy "tips read" on public.tips for select to authenticated
  using (user_id = auth.uid() or (public.is_match_locked(match_id) and not public.is_hidden(user_id)));
drop policy if exists "tips insert" on public.tips;
create policy "tips insert" on public.tips for insert to authenticated
  with check (user_id = auth.uid() and public.tip_valid(match_id, winner, s1, s2));
drop policy if exists "tips update" on public.tips;
create policy "tips update" on public.tips for update to authenticated
  using (user_id = auth.uid() and not public.is_match_locked(match_id))
  with check (user_id = auth.uid() and public.tip_valid(match_id, winner, s1, s2));
drop policy if exists "tips delete" on public.tips;
create policy "tips delete" on public.tips for delete to authenticated
  using (user_id = auth.uid() and not public.is_match_locked(match_id));

drop policy if exists "brackets read" on public.brackets;
create policy "brackets read" on public.brackets for select to authenticated
  using (user_id = auth.uid() or (public.bracket_locked() and not public.is_hidden(user_id)));
drop policy if exists "brackets insert" on public.brackets;
create policy "brackets insert" on public.brackets for insert to authenticated
  with check (user_id = auth.uid() and not public.bracket_locked());
drop policy if exists "brackets update" on public.brackets;
create policy "brackets update" on public.brackets for update to authenticated
  using (user_id = auth.uid() and not public.bracket_locked())
  with check (user_id = auth.uid() and not public.bracket_locked());

create or replace function public.is_group_member(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.group_members where group_id = g and user_id = auth.uid())
$$;

drop policy if exists "groups read" on public.groups;
create policy "groups read" on public.groups for select to authenticated using (public.is_group_member(id));
drop policy if exists "groups update" on public.groups;
create policy "groups update" on public.groups for update to authenticated using (owner = auth.uid());
drop policy if exists "groups delete" on public.groups;
create policy "groups delete" on public.groups for delete to authenticated using (owner = auth.uid());

drop policy if exists "members read" on public.group_members;
create policy "members read" on public.group_members for select to authenticated using (public.is_group_member(group_id));
drop policy if exists "members leave" on public.group_members;
create policy "members leave" on public.group_members for delete to authenticated using (user_id = auth.uid());

-- ---------- RPCs ----------
create or replace function public.create_group(group_name text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.groups(name, owner) values (trim(group_name), auth.uid()) returning * into g;
  insert into public.group_members(group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;

create or replace function public.join_group(code text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into g from public.groups where invite_code = lower(trim(code));
  if not found then raise exception 'Einladungscode unbekannt'; end if;
  insert into public.group_members(group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g;
end $$;

-- ---------- Punkteregeln ----------
-- Standardregeln (globale Rangliste und alle Gruppen ohne eigene Regeln). Hergeleitet mit
-- der Balance-Simulation in sim/ (20 000 simulierte Turniere, siehe README):
--   Sieger 2 · exakt +2 · knapp daneben +1 · Faktor pro zusätzlichem Satz zum Sieg +1
--   (Best of 5 ×1, 7 ×2, 9 ×3, 11 ×4, 13 ×5) · Tipp-Baum 1/2/3/4/6/8/12
create or replace function public.default_scoring()
returns jsonb language sql immutable as $$
  select '{"matches":true,"winner":2,"exact":2,"near":1,"incremental":true,"factor":1,
           "bracket":true,"bracket_points":[1,2,3,4,6,8,12]}'::jsonb
$$;

alter table public.groups add column if not exists scoring jsonb;             -- null = Standardregeln
alter table public.groups add column if not exists scoring_updated_at timestamptz;

/** Gültige Regeln? Wirft eine verständliche Fehlermeldung, sonst die bereinigten Regeln. */
create or replace function public.normalize_scoring(r jsonb)
returns jsonb language plpgsql immutable as $$
declare d jsonb := public.default_scoring(); o jsonb; k text; v numeric; i int;
begin
  if r is null or jsonb_typeof(r) <> 'object' then raise exception 'scoring: object expected'; end if;
  o := d || (r - array(select jsonb_object_keys(r) except select jsonb_object_keys(d)));
  foreach k in array array['matches','incremental','bracket'] loop
    if jsonb_typeof(o->k) <> 'boolean' then raise exception 'scoring: % must be boolean', k; end if;
  end loop;
  foreach k in array array['winner','exact','near'] loop
    if jsonb_typeof(o->k) <> 'number' then raise exception 'scoring: % must be a number', k; end if;
    v := (o->>k)::numeric;
    if v <> trunc(v) or v < 0 or v > 20 then raise exception 'scoring: % must be a whole number 0–20', k; end if;
  end loop;
  if jsonb_typeof(o->'factor') <> 'number' then raise exception 'scoring: factor must be a number'; end if;
  v := (o->>'factor')::numeric;
  if v < 0.25 or v > 2 or (v * 4) <> trunc(v * 4) then raise exception 'scoring: factor must be 0.25–2 in steps of 0.25'; end if;
  if jsonb_typeof(o->'bracket_points') <> 'array' or jsonb_array_length(o->'bracket_points') <> 7 then
    raise exception 'scoring: bracket_points needs 7 numbers'; end if;
  for i in 0..6 loop
    if jsonb_typeof(o->'bracket_points'->i) <> 'number' then raise exception 'scoring: bracket_points must be numbers'; end if;
    v := (o->'bracket_points'->>i)::numeric;
    if v <> trunc(v) or v < 0 or v > 50 then raise exception 'scoring: bracket points must be whole numbers 0–50'; end if;
  end loop;
  if not (o->>'matches')::boolean and not (o->>'bracket')::boolean then
    raise exception 'scoring: at least match tips or the bracket must count'; end if;
  return o;
end $$;

create or replace function public.effective_scoring(grp uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select g.scoring from public.groups g where g.id = grp), public.default_scoring())
$$;

/** Punkte eines Spieltipps nach Regeln r. Satzstände sind aus Sicht von Spieler 1/2 gespeichert. */
create or replace function public.tip_points(r jsonb, best_of int,
  t_winner text, t_s1 int, t_s2 int, m_winner text, m_s1 int, m_s2 int)
returns int language sql immutable as $$
  select case
    when not (r->>'matches')::boolean or m_winner is null or t_winner is distinct from m_winner then 0
    else (with f as (
      select case when (r->>'incremental')::boolean
                  then 1 + (r->>'factor')::numeric * (((best_of + 1) / 2) - 3) else 1 end as x)
      select (round((r->>'winner')::numeric * x)
        + case
            when t_s1 is null or m_s1 is null then 0
            when t_s1 = m_s1 and t_s2 = m_s2 then round((r->>'exact')::numeric * x)
            when abs(least(t_s1, t_s2) - least(m_s1, m_s2)) = 1 then round((r->>'near')::numeric * x)
            else 0 end)::int
      from f)
  end
$$;

/** Nur der Gründer ändert die Regeln seiner Gruppe. null setzt auf Standard zurück. */
create or replace function public.set_group_scoring(grp uuid, rules jsonb)
returns public.groups language plpgsql security definer set search_path = public as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into g from public.groups where id = grp;
  if not found or g.owner <> auth.uid() then raise exception 'only the group owner can change the rules'; end if;
  update public.groups
     set scoring = case when rules is null then null else public.normalize_scoring(rules) end,
         scoring_updated_at = now()
   where id = grp returning * into g;
  return g;
end $$;

-- Rangliste: global (grp null, Standardregeln) oder für eine Gruppe, in der man Mitglied ist
-- (mit deren Regeln).
drop function if exists public.leaderboard(uuid);
create function public.leaderboard(grp uuid default null)
returns table(user_id uuid, display_name text, points int, match_points int, bracket_points int,
              correct int, exact int, near int, tipped int)
language sql stable security definer set search_path = public as $$
  with r as (select public.effective_scoring(grp) as r),
  users as (
    select p.id, p.display_name from public.profiles p
    where (not p.hidden or p.id = auth.uid())
      and (grp is null or exists(select 1 from public.group_members gm where gm.group_id = grp and gm.user_id = p.id))
  ),
  mt as (
    select t.user_id,
      sum(public.tip_points(r.r, m.best_of, t.winner, t.s1, t.s2, m.winner, m.s1, m.s2))::int as pts,
      count(*) filter (where t.winner = m.winner)::int as correct,
      count(*) filter (where t.winner = m.winner and t.s1 = m.s1 and t.s2 = m.s2)::int as exact,
      count(*) filter (where t.winner = m.winner and not (t.s1 = m.s1 and t.s2 = m.s2)
                        and abs(least(t.s1, t.s2) - least(m.s1, m.s2)) = 1)::int as near,
      count(*)::int as tipped
    from public.tips t join public.matches m on m.id = t.match_id, r
    where m.winner is not null
    group by t.user_id
  ),
  bt as (
    select b.user_id, sum((r.r->'bracket_points'->>(m.round - 1))::int)::int as pts
    from public.brackets b
    join public.matches m on m.winner is not null and b.picks ->> m.id = m.winner, r
    where (r.r->>'bracket')::boolean
    group by b.user_id
  )
  select u.id, u.display_name,
         coalesce(mt.pts,0) + coalesce(bt.pts,0),
         coalesce(mt.pts,0), coalesce(bt.pts,0),
         coalesce(mt.correct,0), coalesce(mt.exact,0), coalesce(mt.near,0), coalesce(mt.tipped,0)
  from users u
  left join mt on mt.user_id = u.id
  left join bt on bt.user_id = u.id
  where grp is null or public.is_group_member(grp)
  order by 3 desc, 6 desc, 2 asc
$$;

grant execute on function public.leaderboard(uuid) to authenticated;
grant execute on function public.set_group_scoring(uuid, jsonb) to authenticated;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;

-- Live-Updates für Spielstände
do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null; end $$;

-- ---------- Startzeit-Schutz ----------
-- Hat eine Session begonnen, darf eine spätere Änderung der Startzeit (z. B. durch
-- einen Fehler oder Vandalismus auf Wikipedia) das Spiel nicht wieder zum Tippen öffnen.
create or replace function public.keep_start_time()
returns trigger language plpgsql as $$
begin
  if old.start_time is not null and old.start_time <= now()
     and (new.start_time is null or new.start_time > old.start_time) then
    new.start_time := old.start_time;
  end if;
  return new;
end $$;
drop trigger if exists matches_keep_start on public.matches;
create trigger matches_keep_start before update on public.matches
for each row execute function public.keep_start_time();

-- ---------- Konto löschen ----------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  -- Gruppen, die man selbst gegründet hat, verschwinden mit (on delete cascade)
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Rechte ----------
-- Neue Supabase-Projekte vergeben teils zu viele Rechte (z. B. TRUNCATE). Erst alles
-- entziehen, dann nur das Nötige erlauben. Zeilen-Regeln (RLS) gelten zusätzlich.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.players, public.matches, public.app_settings to anon, authenticated;
grant select, update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.tips to authenticated;
grant select, insert, update on public.brackets to authenticated;
grant select, update (name), delete on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;

-- Hilfsfunktionen, die die Zeilen-Regeln aufrufen, und die RPCs der App
grant execute on function public.match_locked(public.matches), public.is_match_locked(text),
  public.bracket_locked(), public.is_hidden(uuid), public.tip_valid(text, text, int, int), public.is_group_member(uuid),
  public.touch_updated_at(), public.keep_start_time(),
  public.leaderboard(uuid), public.set_group_scoring(uuid, jsonb), public.default_scoring(),
  public.create_group(text), public.join_group(text), public.delete_my_account()
  to authenticated;
