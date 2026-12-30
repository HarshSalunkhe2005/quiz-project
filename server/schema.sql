-- Tables for the quiz. Runs on every deploy, so everything here must be safe to run again.

create table if not exists quizzes (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 100),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  published boolean not null default false,
  block_repeats boolean not null default true,
  one_per_device boolean not null default false,
  qualifying_score int not null default 50 check (qualifying_score >= 0),
  -- [{ "text": "...", "options": ["...", "..."], "correct": 0, "seconds": 15 }]
  questions jsonb not null default '[]' check (jsonb_typeof(questions) = 'array'),
  created_at timestamptz not null default now(),
  check (opens_at < closes_at),
  constraint one_quiz_at_a_time exclude using gist (tstzrange(opens_at, closes_at) with &&) where (published)
);

create table if not exists attempts (
  id bigint generated always as identity primary key,
  quiz_id bigint not null references quizzes (id) on delete cascade,
  token_hash text not null unique,
  name text not null check (char_length(name) between 1 and 100),
  class text not null check (char_length(class) between 1 and 20),
  school text not null check (char_length(school) between 1 and 150),
  -- Name, class and school in lower case. Empty when the quiz allows repeats.
  repeat_key text,
  question_index int not null default 0,
  question_started_at timestamptz not null default now(),
  -- [{ "choice": 2, "ms": 4180 }], choice is null when time ran out
  answers jsonb not null default '[]',
  score int not null default 0,
  total_ms int not null default 0,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (quiz_id, repeat_key)
);
create index if not exists attempts_leaderboard on attempts (quiz_id, score desc, total_ms) where finished_at is not null;

-- One admin. The password is set through a link from new_admin_link().
create table if not exists admin (
  id int primary key default 1 check (id = 1),
  password_hash text not null
);
create table if not exists admin_links (token_hash text primary key, expires_at timestamptz not null);
create table if not exists admin_sessions (token_hash text primary key, expires_at timestamptz not null);

create table if not exists rate_limits (
  key text primary key,
  hits int not null,
  resets_at timestamptz not null
);

-- Run "select new_admin_link();" in the Neon SQL editor to set or reset the admin password.
create or replace function new_admin_link(site text default 'https://quizairg.vercel.app') returns text
language plpgsql as $$
declare
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  delete from admin_links;
  insert into admin_links values (encode(sha256(token::bytea), 'hex'), now() + interval '1 hour');
  return site || '/admin#setup=' || token;
end
$$;
