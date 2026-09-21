-- Migração: formato "Torneio" (duplas fixas, evento único, com grupos e/ou
-- mata-mata à escolha do admin).
--
-- Rode este arquivo no SQL Editor do Supabase (New query > cole tudo > Run).
-- É seguro rodar mais de uma vez.
--
-- A coluna `pairs` já existia no schema (sobrou de uma versão antiga da Liga
-- tradicional) e volta a ser usada agora, sem precisar de migração.

/* 1. Formato novo na constraint ------------------------------------------ */

alter table public.leagues drop constraint if exists leagues_format_check;
alter table public.leagues add constraint leagues_format_check
  check (format in ('liga', 'americano', 'torneio'));

/* 2. Colunas novas --------------------------------------------------------- */

alter table public.leagues
  add column if not exists tournament_mode  text not null default 'grupos',
  add column if not exists qualifiers_count int not null default 4,
  add column if not exists bracket          jsonb not null default '{}';

/* 3. Avisa a API do Supabase pra reler o schema -------------------------- */

notify pgrst, 'reload schema';
