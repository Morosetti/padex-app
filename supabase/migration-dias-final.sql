-- Migração: travamento progressivo dos dias + final no fim de cada dia.
--
-- Rode este arquivo no SQL Editor do Supabase (New query > cole tudo > Run).
-- É seguro rodar mais de uma vez.
--
-- ATENÇÃO: nesta versão o formato "Liga tradicional" passou a usar atletas
-- individuais (coluna `players`) em vez de duplas fixas (coluna `pairs`).
-- Ligas criadas antes disso ficam sem participantes na tela — o melhor é
-- excluí-las pelo app e criar de novo.

/* 1. Colunas novas ------------------------------------------------------- */

alter table public.leagues
  add column if not exists progressive_unlock boolean not null default true,
  add column if not exists final_enabled      boolean not null default false;

-- garante também as de acesso/rebaixamento, caso este seja um banco antigo
alter table public.leagues
  add column if not exists promotion_enabled boolean not null default false,
  add column if not exists promotion_spots   int not null default 0,
  add column if not exists relegation_spots  int not null default 0;

/* 2. Apaga TODAS as versões de create_league ----------------------------- */
-- O Postgres permite sobrecarga (mesmo nome, parâmetros diferentes), então
-- mudar a assinatura sem apagar as antigas deixa o banco ambíguo.

do $fix$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as assinatura
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname = 'create_league'
  loop
    execute 'drop function ' || r.assinatura || ' cascade';
  end loop;
end
$fix$;

/* 3. Recria com os dois parâmetros novos --------------------------------- */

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
as $body$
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
$body$;

/* 4. Permissão, sempre com a lista de argumentos ------------------------- */

grant execute on function public.create_league(
  text, text, int, int, int, int, int, int[], date, jsonb, text, text,
  boolean, int, int, boolean, boolean
) to authenticated;

/* 5. Avisa a API do Supabase pra reler o schema -------------------------- */

notify pgrst, 'reload schema';
