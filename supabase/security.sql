-- Access rules for the quiz database. Safe to run again.
-- Players can read the settings and add a result. Only an admin can read results, delete them or change settings.
begin;

create schema if not exists private;
create table if not exists private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.admins enable row level security;
revoke all on schema private from public, anon;
revoke all on private.admins from public, anon, authenticated;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;
revoke all on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.app_settings enable row level security;
alter table public.quiz_results enable row level security;

drop policy if exists "Enable delete for all users" on public.quiz_results;
drop policy if exists "Enable insert for all users" on public.quiz_results;
drop policy if exists "Enable read access for all users" on public.quiz_results;
drop policy if exists "Players add a result" on public.quiz_results;
drop policy if exists "Admins read results" on public.quiz_results;
drop policy if exists "Admins delete results" on public.quiz_results;
drop policy if exists "Everyone reads settings" on public.app_settings;
drop policy if exists "Admins change settings" on public.app_settings;

revoke all on public.app_settings, public.quiz_results from anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant insert on public.quiz_results to anon, authenticated;
grant update (value) on public.app_settings to authenticated;
grant select, delete on public.quiz_results to authenticated;

create policy "Players add a result" on public.quiz_results for insert to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 100
  and char_length(trim(class)) between 1 and 20
  and char_length(trim(school)) between 1 and 150
  and score between 0 and 1000
  and total_time_ms between 0 and 86400000
);
create policy "Admins read results" on public.quiz_results for select to authenticated using ((select private.is_admin()));
create policy "Admins delete results" on public.quiz_results for delete to authenticated using ((select private.is_admin()));
create policy "Everyone reads settings" on public.app_settings for select to anon, authenticated using (true);
create policy "Admins change settings" on public.app_settings for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

-- Answers "has this student already played?" without showing anyone the results.
create or replace function public.has_played(p_name text, p_class text, p_school text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.quiz_results
    where lower(trim(name)) = lower(trim(p_name))
      and lower(trim(class)) = lower(trim(p_class))
      and lower(trim(school)) = lower(trim(p_school))
  )
$$;
revoke all on function public.has_played(text, text, text) from public;
grant execute on function public.has_played(text, text, text) to anon, authenticated;

commit;

-- To make someone an admin: add them under Authentication > Users, then run
--   insert into private.admins (user_id) select id from auth.users where email = 'their email';
