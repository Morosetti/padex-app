-- Migração: convite por código fixo (resetável pelo admin).
--
-- Rode este arquivo no SQL Editor do Supabase (New query > cole tudo > Run).
-- É seguro rodar mais de uma vez.
--
-- A página de perfil (foto + estatísticas) não precisa de nenhuma migração:
-- ela só lê dados que já existem (league_members + leagues.players/matches).

/* 1. Função que gera o código -------------------------------------------- */
-- 6 caracteres, sem 0/O/1/I/L pra evitar confusão na hora de digitar.

create or replace function public.generate_invite_code()
returns text
language sql
as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (floor(random() * 32) + 1)::int, 1), '')
  from generate_series(1, 6);
$$;

/* 2. Coluna nova, com backfill pras ligas que já existem ------------------ */

alter table public.leagues
  add column if not exists invite_code text;

update public.leagues
   set invite_code = public.generate_invite_code()
 where invite_code is null;

alter table public.leagues
  alter column invite_code set default public.generate_invite_code();

do $fix$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'leagues_invite_code_key'
  ) then
    alter table public.leagues add constraint leagues_invite_code_key unique (invite_code);
  end if;
end
$fix$;

/* 3. Função de entrada por código ------------------------------------------ */
-- Sempre entra como "viewer" — nunca como admin. Roda como security definer
-- pra não depender de a pessoa já enxergar a liga via RLS.

create or replace function public.join_league_by_code(
  p_code text,
  p_display_name text,
  p_photo_url text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $body$
declare
  target_id uuid;
begin
  select id into target_id
    from public.leagues
   where invite_code = upper(trim(p_code));

  if target_id is null then
    raise exception 'invalid_invite_code';
  end if;

  insert into public.league_members (league_id, uid, role, display_name, photo_url)
  values (target_id, auth.uid(), 'viewer', p_display_name, p_photo_url)
  on conflict (league_id, uid) do nothing;

  return target_id;
end;
$body$;

grant execute on function public.join_league_by_code(text, text, text) to authenticated;

/* 4. Vincular a conta a um atleta já cadastrado (placeholder) ------------- */
-- Pra quando alguém que já jogava (só nome, sem conta) cria login e entra na
-- liga: deixa a pessoa "assumir" aquele atleta sem mudar nenhum placar ou
-- histórico já lançado (mesmo id do jogador, só ganha um uid).

create or replace function public.claim_player(
  p_league_id uuid,
  p_player_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $body$
declare
  v_uid text := auth.uid()::text;
  v_is_member boolean;
  v_already_claimed boolean;
  v_players jsonb;
  v_updated jsonb;
  v_ok boolean;
begin
  select exists(
    select 1 from public.league_members
    where league_id = p_league_id and uid = auth.uid()
  ) into v_is_member;
  if not v_is_member then
    raise exception 'not_a_member';
  end if;

  select players into v_players from public.leagues where id = p_league_id;
  if v_players is null then
    raise exception 'league_not_found';
  end if;

  select exists(
    select 1 from jsonb_array_elements(v_players) as p
    where (p->>'uid') = v_uid
  ) into v_already_claimed;
  if v_already_claimed then
    raise exception 'already_claimed';
  end if;

  select jsonb_agg(
    case
      when (elem->>'id') = p_player_id and (elem->>'uid') is null
        then elem || jsonb_build_object('uid', v_uid)
      else elem
    end
  )
  into v_updated
  from jsonb_array_elements(v_players) as elem;

  select exists(
    select 1 from jsonb_array_elements(v_updated) as e
    where (e->>'id') = p_player_id and (e->>'uid') = v_uid
  ) into v_ok;
  if not v_ok then
    raise exception 'player_unavailable';
  end if;

  update public.leagues set players = v_updated, updated_at = now() where id = p_league_id;
end;
$body$;

grant execute on function public.claim_player(uuid, text) to authenticated;

/* 5. Avisa a API do Supabase pra reler o schema -------------------------- */

notify pgrst, 'reload schema';
