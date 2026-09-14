-- Migração: opção de repetição de parceiro.
--
-- Rode no SQL Editor do Supabase (New query > cole > Run). Seguro rodar mais
-- de uma vez. Desta vez a função create_league NÃO muda — só entra uma coluna
-- nova, que o app grava logo depois de criar a liga.
--
-- Valores: 'nunca' | 'evitar' (padrão) | 'livre'
--
-- Os ajustes manuais de pontos ficam dentro da coluna `players` (jsonb), que
-- já existe — não precisam de migração.

alter table public.leagues
  add column if not exists partner_repeat text not null default 'evitar';

notify pgrst, 'reload schema';
