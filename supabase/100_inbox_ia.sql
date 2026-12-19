-- 100 · IA do RAC Inbox (Evolução Lote 3, roteiro decidido pelo dono em 19/12/2026). APLICADA em produção em 19/12/2026 (conferida por leitura: ações, teto, RLS, gatilhos e catálogo). Aditiva e pode rodar de novo sem erro.
-- O que muda:
--   1) tabela NOVA public.inbox_ia: o cache do resumo (tipo 'resumo'), da extração (tipo 'extrair') e da resposta sugerida (tipo 'resposta') de uma mensagem ou conversa
--      (ref = id da mensagem, ou "c-<hash>" da conversa; a resposta acrescenta ":<tom>"). Assim a mesma análise não é paga de novo. Toda linha precisa de uma chamada REAL
--      concluída em ia_uso, da mesma pessoa, da ação 'inbox.<tipo>' e com a mesma chave (gatilho inbox_ia_conferir): resposta DEMO, inventada ou de outra ação nunca entra.
--      Linhas não se alteram (pedir de novo = apagar e pedir). O banco guarda só as 400 mais recentes de cada pessoa.
--   2) ia_config: o banco passa a aceitar 'inbox.resumo', 'inbox.extrair' e 'inbox.resposta' em acoes_reais, nunca para a casa, e liga as três na casa que já está em REAL.
--   3) teto do módulo: limites_modulo_usd.inbox = 5 (US$ 5/mês para todas as ações inbox.*, conferido em ia_reservar desde a 087).
-- Não muda: modo, limite em reais, câmbio, margens e as outras ações. Só o dono lê e grava (a casa fica de fora), com a trava "mfa"; nada para anon.
--   Entra no backup do site só para exportar (NUCLEO.SEG_TABELAS, so:"exportar": depende do registro da chamada).
-- Rollback: update public.ia_config set acoes_reais = array_remove(array_remove(array_remove(acoes_reais,'inbox.resumo'),'inbox.extrair'),'inbox.resposta'),
--   limites_modulo_usd = limites_modulo_usd - 'inbox'; drop table public.inbox_ia; (a restrição de ações aceitas pode ficar).
-- Requer a 016 (ia_uso, ia_config), a 087 (limites_modulo_usd), a 002 (membros), a 022 (rac_aal_ok) e a 099 (lista de ações aceitas da Saúde). Se a 099 rodar de novo, rode esta logo depois.
begin;

create table if not exists public.inbox_ia (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo      text not null check (tipo in ('resumo', 'extrair', 'resposta')),
  ref       text not null check (ref ~ '^[A-Za-z0-9_:-]{1,80}$'),
  resultado jsonb not null check (jsonb_typeof(resultado) = 'object'),
  modelo    text not null check (modelo ~ '^[a-z0-9.-]{3,60}$'),
  ia_uso_id uuid not null,
  chave     text not null check (chave ~ '^[A-Za-z0-9_:-]{8,80}$'),
  criado    timestamptz not null default now(),
  primary key (user_id, tipo, ref)
);
create index if not exists inbox_ia_recentes on public.inbox_ia (user_id, criado desc);

/* a linha só entra com a chamada REAL concluída desta pessoa, desta ação e com a mesma chave; nada se altera depois */
create or replace function public.inbox_ia_conferir() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'a análise da IA não se altera (apague e peça de novo)' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.ia_uso u
     where u.id = new.ia_uso_id and u.user_id = new.user_id and u.dono = new.user_id
       and u.acao = 'inbox.' || new.tipo and u.estado = 'concluido' and u.idempotencia = new.chave) then
    raise exception 'análise do Inbox sem chamada REAL concluída' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.inbox_ia_conferir() from public, anon, authenticated;
drop trigger if exists inbox_ia_conferir on public.inbox_ia;
create trigger inbox_ia_conferir before insert or update on public.inbox_ia
  for each row execute function public.inbox_ia_conferir();

/* o cache guarda só as 400 análises mais recentes de cada pessoa */
create or replace function public.inbox_ia_podar() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  delete from public.inbox_ia s
   where s.user_id = new.user_id
     and (s.tipo, s.ref) not in (select x.tipo, x.ref from public.inbox_ia x where x.user_id = new.user_id order by x.criado desc, x.ref desc limit 400);
  return null;
end $$;
revoke all on function public.inbox_ia_podar() from public, anon, authenticated;
drop trigger if exists inbox_ia_podar on public.inbox_ia;
create trigger inbox_ia_podar after insert on public.inbox_ia
  for each row execute function public.inbox_ia_podar();

do $$
declare t text;
begin
  foreach t in array array['inbox_ia'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format($p$create policy "so o dono" on public.%I for all to authenticated
      using (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
      with check (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))$p$, t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon', t);
  end loop;
end $$;
grant select, insert, delete on public.inbox_ia to authenticated;      -- o site grava a análise (o gatilho confere a chamada)

-- ações aceitas: as dez que a 099 deixou + as três do Inbox; nenhuma delas para a casa
alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta', 'inbox.resumo', 'inbox.extrair', 'inbox.resposta']::text[]);
alter table public.ia_config drop constraint if exists ia_config_inbox_so_dono;
alter table public.ia_config add constraint ia_config_inbox_so_dono
  check (not (acoes_reais_casa && array['inbox.resumo', 'inbox.extrair', 'inbox.resposta']::text[]));

update public.ia_config
   set acoes_reais = acoes_reais || array(select a from unnest(array['inbox.resumo', 'inbox.extrair', 'inbox.resposta']::text[]) a where not (a = any (acoes_reais))),
       atualizado_em = now()
 where modo = 'REAL' and not (acoes_reais @> array['inbox.resumo', 'inbox.extrair', 'inbox.resposta']::text[]);
update public.ia_config set limites_modulo_usd = limites_modulo_usd || '{"inbox":5}'::jsonb
 where limites_modulo_usd -> 'inbox' is distinct from '5'::jsonb;

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('inbox_ia', true, true, '100', 'Resumo, informações extraídas e respostas sugeridas pela IA para e-mails do Inbox (cache para não pagar de novo); só o dono')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, limites_modulo_usd from public.ia_config;
--   select relrowsecurity from pg_class where relname = 'inbox_ia';
--   select policyname, permissive from pg_policies where tablename = 'inbox_ia';
