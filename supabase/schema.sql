-- Schema do Padex para Supabase (Postgres).
-- Rode este arquivo inteiro no SQL Editor do seu projeto Supabase
-- (painel do Supabase > SQL Editor > New query > cole tudo > Run).

create extension if not exists pgcrypto;

/* ------------------------------------------------------------------ */
/*  Tabelas                                                            */
/* ------------------------------------------------------------------ */

create table public.leagues (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  owner_uid         uuid not null references auth.users(id),
  format            text not null check (format in ('liga', 'americano')),
  points_win        int not null default 3,
  points_loss       int not null default 0,
  rounds_count      int not null default 1,
  courts_count      int not null default 1,
  matches_per_day   int,
  playable_weekdays int[],
  start_date        date,
  promotion_enabled boolean not null default false,
  promotion_spots   int not null default 0,
  relegation_spots  int not null default 0,
  progressive_unlock boolean not null default true,
  final_enabled      boolean not null default false,
  partner_repeat     text not null default 'evitar',
  groups            jsonb not null default '[]',
  pairs             jsonb not null default '[]',
  players           jsonb not null default '[]',
  matches           jsonb not null default '[]',
  byes              jsonb not null default '{}',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.league_members (
  league_id     uuid not null references public.leagues(id) on delete cascade,
  uid           uuid not null references auth.users(id),
  role          text not null check (role in ('admin', 'viewer')),
  display_name  text,
  photo_url     text,
  joined_at     timestamptz not null default now(),
  primary key (league_id, uid)
);

create index league_members_uid_idx on public.league_members (uid);

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

/* ------------------------------------------------------------------ */
/*  Funções auxiliares (security definer pra evitar recursão nas       */
/*  próprias políticas de league_members)                              */
/* ------------------------------------------------------------------ */

create or replace function public.is_league_member(p_league_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.league_members
    where league_id = p_league_id and uid = auth.uid()
  );
$$;

create or replace function public.league_role(p_league_id uuid)
returns text
language sql
security definer
set search_path = public
as $$
  select role from public.league_members
  where league_id = p_league_id and uid = auth.uid();
$$;

/* ------------------------------------------------------------------ */
/*  Políticas: leagues                                                  */
/* ------------------------------------------------------------------ */

-- Qualquer pessoa logada pode ler uma liga pelo id — o próprio link
-- (um uuid impossível de adivinhar) já funciona como o convite. Isso também
-- resolve o "ovo e a galinha": pra entrar como viewer, a pessoa precisa
-- conseguir ler a liga antes de já ser membro dela.
create policy "signed-in users can read a league by id"
on public.leagues for select
using (auth.uid() is not null);

create policy "signed-in users can create a league they own"
on public.leagues for insert
with check (owner_uid = auth.uid());

create policy "admins can update their league"
on public.leagues for update
using (public.league_role(id) = 'admin');

create policy "owner can delete their league"
on public.leagues for delete
using (owner_uid = auth.uid());

/* ------------------------------------------------------------------ */
/*  Políticas: league_members                                          */
/* ------------------------------------------------------------------ */

create policy "members can read the member list"
on public.league_members for select
using (public.is_league_member(league_id));

-- Qualquer pessoa logada pode se adicionar como "viewer" (o convite por
-- link). Só quem é dono da liga pode se adicionar como "admin" — isso só
-- acontece uma vez, na criação (veja create_league mais abaixo).
create policy "join as viewer, or as admin when creating your own league"
on public.league_members for insert
with check (
  uid = auth.uid()
  and (
    role = 'viewer'
    or (
      role = 'admin'
      and exists (select 1 from public.leagues l where l.id = league_id and l.owner_uid = auth.uid())
    )
  )
);

create policy "admins manage members, except the owner"
on public.league_members for update
using (
  public.league_role(league_id) = 'admin'
  and uid <> (select owner_uid from public.leagues where id = league_id)
);

create policy "admins remove members, except the owner"
on public.league_members for delete
using (
  public.league_role(league_id) = 'admin'
  and uid <> (select owner_uid from public.leagues where id = league_id)
);

/* ------------------------------------------------------------------ */
/*  Criação de liga: uma função só, rodando como uma transação          */
/* ------------------------------------------------------------------ */

do $fix$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as assinatura
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'create_league'
  loop
    execute 'drop function ' || r.assinatura || ' cascade';
  end loop;
end
$fix$;

create function public.create_league(
  p_name text,
  p_format text,
  p_points_win int,
  p_points_loss int,
  p_rounds_count int,
  p_courts_count int,
  p_matches_per_day int,
  p_playable_weekdays int[],
  p_start_date date,
  p_groups jsonb,
  p_display_name text,
  p_photo_url text,
  p_promotion_enabled boolean default false,
  p_promotion_spots int default 0,
  p_relegation_spots int default 0,
  p_progressive_unlock boolean default true,
  p_final_enabled boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  insert into public.leagues (
    name, owner_uid, format, points_win, points_loss, rounds_count, courts_count,
    matches_per_day, playable_weekdays, start_date, groups,
    promotion_enabled, promotion_spots, relegation_spots,
    progressive_unlock, final_enabled
  ) values (
    p_name, auth.uid(), p_format, p_points_win, p_points_loss, p_rounds_count, p_courts_count,
    p_matches_per_day, p_playable_weekdays, p_start_date, coalesce(p_groups, '[]'::jsonb),
    coalesce(p_promotion_enabled, false), coalesce(p_promotion_spots, 0), coalesce(p_relegation_spots, 0),
    coalesce(p_progressive_unlock, true), coalesce(p_final_enabled, false)
  ) returning id into new_id;

  insert into public.league_members (league_id, uid, role, display_name, photo_url)
  values (new_id, auth.uid(), 'admin', p_display_name, p_photo_url);

  return new_id;
end;
$$;

grant execute on function public.create_league to authenticated;

/* ------------------------------------------------------------------ */
/*  Realtime: liga as tabelas ao canal padrão do Supabase Realtime      */
/* ------------------------------------------------------------------ */

alter publication supabase_realtime add table public.leagues;
alter publication supabase_realtime add table public.league_members;
