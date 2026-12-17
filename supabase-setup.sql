-- Mural exclusivo do aplicativo infantil. Execute no projeto da campanha.
-- Nao altera o mural adulto nem o diario privado de nenhum aplicativo.
begin;

create table public.kids_reflections (
  id uuid primary key default gen_random_uuid(),
  day smallint not null check (day between 1 and 15),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  content text not null check (char_length(btrim(content)) between 1 and 12000),
  created_at timestamptz not null default now(),
  unique(author_id, day)
);
create table public.kids_comments (
  id uuid primary key default gen_random_uuid(),
  reflection_id uuid not null references public.kids_reflections(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  content text not null check (char_length(btrim(content)) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index kids_reflections_day_created on public.kids_reflections(day,created_at);
create index kids_comments_reflection_created on public.kids_comments(reflection_id,created_at);
create index kids_comments_author_created on public.kids_comments(author_id,created_at);

alter table public.kids_reflections enable row level security;
alter table public.kids_comments enable row level security;

create policy kids_reflections_read on public.kids_reflections for select to anon, authenticated using (true);
create policy kids_reflections_insert on public.kids_reflections for insert to authenticated
  with check (author_id = (select auth.uid()) and now() < timestamptz '2027-01-01 03:00:00+00');
create policy kids_reflections_delete on public.kids_reflections for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_campaign_admin()));
create policy kids_comments_read on public.kids_comments for select to anon, authenticated using (true);
create policy kids_comments_insert on public.kids_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and now() < timestamptz '2027-01-01 03:00:00+00');
create policy kids_comments_delete on public.kids_comments for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_campaign_admin()));

-- No UPDATE grant or policy: removing and republishing requires an explicit action.
revoke all on public.kids_reflections, public.kids_comments from anon, authenticated;
grant select on public.kids_reflections, public.kids_comments to anon, authenticated;
grant insert, delete on public.kids_reflections, public.kids_comments to authenticated;

create function campaign_private.check_kids_publication()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  latest timestamptz;
  total integer;
begin
  if uid is null then raise exception 'authentication_required'; end if;
  if now() >= timestamptz '2027-01-01 03:00:00+00' then raise exception 'campaign_closed'; end if;
  if new.author_id <> uid then raise exception 'ownership_required'; end if;
  -- Serialize publication limits for each session, including concurrent requests.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  new.created_at := now();
  new.display_name := btrim(new.display_name);
  if tg_table_name = 'kids_comments' then
    select count(*), max(created_at) into total, latest from public.kids_comments where author_id = uid;
    if total >= 200 or latest > now() - interval '8 seconds' then raise exception 'rate_limit'; end if;
  else
    select count(*), max(created_at) into total, latest from public.kids_reflections where author_id = uid;
    if total >= 15 or latest > now() - interval '8 seconds' then raise exception 'rate_limit'; end if;
  end if;
  return new;
end;
$$;
revoke all on function campaign_private.check_kids_publication() from public, anon, authenticated;
create trigger guard_reflection before insert on public.kids_reflections for each row execute function campaign_private.check_kids_publication();
create trigger guard_comment before insert on public.kids_comments for each row execute function campaign_private.check_kids_publication();

commit;
