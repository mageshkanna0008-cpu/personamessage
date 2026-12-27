-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to re-run.
create table if not exists public.characters (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb not null check (length(data::text) < 200000),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.messages (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id uuid not null,
  data jsonb not null check (length(data::text) < 20000),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.shared_messages (
  id text primary key,
  message jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.usage (
  key text not null, day date not null default current_date, n int not null default 1,
  primary key (key, day)
);

alter table public.characters enable row level security;
alter table public.messages enable row level security;
alter table public.shared_messages enable row level security; -- no policies: server only
alter table public.usage enable row level security;           -- no policies: server only

drop policy if exists own_characters on public.characters;
create policy own_characters on public.characters for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_messages on public.messages;
create policy own_messages on public.messages for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.characters, public.messages to authenticated;
grant all on public.characters, public.messages, public.shared_messages, public.usage to service_role;
revoke all on public.shared_messages, public.usage from anon, authenticated;

create or replace function public.bump_usage(p_key text, p_limit int) returns boolean
language sql security definer set search_path = public as $$
  insert into usage as u (key) values (p_key)
  on conflict (key, day) do update set n = u.n + 1
  returning n <= p_limit;
$$;
revoke all on function public.bump_usage(text, int) from public, anon, authenticated;
grant execute on function public.bump_usage(text, int) to service_role;
